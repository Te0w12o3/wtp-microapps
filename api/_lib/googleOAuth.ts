import { createHmac, timingSafeEqual } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from './firebaseAdmin.js';

export interface StoredCalendarToken {
  refreshToken: string;
  accessToken?: string;
  expiryDate?: number;
}

export function getGoogleOAuthConfig() {
  const rawId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const rawSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const clientId = rawId && !rawId.startsWith('PEGAR_AQUI') ? rawId : '';
  const clientSecret = rawSecret && !rawSecret.startsWith('PEGAR_AQUI') ? rawSecret : '';
  const stateSecret = process.env.OAUTH_STATE_SECRET || clientSecret || '';
  return { clientId, clientSecret, stateSecret };
}

export function signState(payload: { appId: string; uid: string; ts: number }, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyState(
  state: string,
  secret: string,
): { appId: string; uid: string; ts: number } | null {
  const parts = state.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = createHmac('sha256', secret).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
    appId?: string;
    uid?: string;
    ts?: number;
  };
  if (!parsed.appId || !parsed.uid || !parsed.ts) return null;
  if (Date.now() - parsed.ts > 15 * 60 * 1000) return null;
  return { appId: parsed.appId, uid: parsed.uid, ts: parsed.ts };
}

export async function getValidCalendarAccessToken(appId: string): Promise<string | null> {
  const { clientId, clientSecret } = getGoogleOAuthConfig();
  if (!clientId || !clientSecret) return null;

  const db = adminDb();
  const tokenRef = db.collection('calendarTokens').doc(appId);
  const snap = await tokenRef.get();
  if (!snap.exists) return null;

  const data = snap.data() as StoredCalendarToken;
  if (!data.refreshToken) return null;

  if (data.accessToken && data.expiryDate && data.expiryDate > Date.now() + 60_000) {
    return data.accessToken;
  }

  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: data.refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!res.ok) {
    console.error('[Google OAuth refresh]', res.status, await res.text());
    return null;
  }

  const refreshed = (await res.json()) as { access_token: string; expires_in: number };
  const expiryDate = Date.now() + refreshed.expires_in * 1000;

  await tokenRef.set(
    {
      accessToken: refreshed.access_token,
      expiryDate,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  return refreshed.access_token;
}
