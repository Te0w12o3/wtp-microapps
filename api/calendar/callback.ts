import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, getAppUrl } from '../_lib/firebaseAdmin.js';
import { getGoogleOAuthConfig, verifyState } from '../_lib/googleOAuth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const appUrl = getAppUrl(req);
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const { clientId, clientSecret, stateSecret } = getGoogleOAuthConfig();

  if (!code || !state || !clientId || !clientSecret) {
    return res.redirect(302, `${appUrl}/dashboard?calendar=error`);
  }

  const verified = verifyState(state, stateSecret);
  if (!verified) {
    return res.redirect(302, `${appUrl}/dashboard?calendar=invalid_state`);
  }

  try {
    const redirectUri = `${appUrl}/api/calendar/callback`;
    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    });

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!tokenRes.ok) {
      console.error('[Calendar callback token error]', tokenRes.status, await tokenRes.text());
      return res.redirect(302, `${appUrl}/app/${verified.appId}?tab=integrations&calendar=error`);
    }

    const tokens = (await tokenRes.json()) as {
      access_token: string;
      expires_in: number;
      refresh_token?: string;
    };

    const db = adminDb();
    const tokenRef = db.collection('calendarTokens').doc(verified.appId);
    const prevSnap = await tokenRef.get();
    const refreshToken = tokens.refresh_token || (prevSnap.data()?.refreshToken as string | undefined);

    if (!refreshToken) {
      return res.redirect(302, `${appUrl}/app/${verified.appId}?tab=integrations&calendar=missing_refresh`);
    }

    await tokenRef.set({
      refreshToken,
      accessToken: tokens.access_token,
      expiryDate: Date.now() + tokens.expires_in * 1000,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const appRef = db.collection('microapps').doc(verified.appId);
    const appSnap = await appRef.get();
    const slug = appSnap.data()?.slug as string | undefined;

    await appRef.set(
      { calendarConnected: true, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );

    if (slug) {
      await db
        .collection('slugs')
        .doc(slug)
        .set({ calendarConnected: true, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }

    return res.redirect(302, `${appUrl}/app/${verified.appId}?tab=integrations&calendar=connected`);
  } catch (err) {
    console.error('[Calendar callback error]', err);
    return res.redirect(302, `${appUrl}/app/${verified.appId}?tab=integrations&calendar=error`);
  }
}
