import type { VercelRequest, VercelResponse } from '@vercel/node';
import { adminDb, getAppUrl, requireAuthUser } from '../_lib/firebaseAdmin.js';
import { getGoogleOAuthConfig, signState } from '../_lib/googleOAuth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const { clientId, clientSecret, stateSecret } = getGoogleOAuthConfig();
  if (!clientId || !clientSecret) {
    return res.status(503).json({
      error: 'CALENDAR_NOT_CONFIGURED',
      message: 'Falta configurar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en Vercel.',
    });
  }

  try {
    const user = await requireAuthUser(req);
    const appId = typeof req.query.appId === 'string' ? req.query.appId.trim() : '';
    if (!appId) {
      return res.status(400).json({ error: 'MISSING_APP_ID' });
    }

    const appSnap = await adminDb().collection('microapps').doc(appId).get();
    if (!appSnap.exists || appSnap.data()?.ownerId !== user.uid) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }

    const appUrl = getAppUrl(req);
    const redirectUri = `${appUrl}/api/calendar/callback`;
    const state = signState({ appId, uid: user.uid, ts: Date.now() }, stateSecret);

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set(
      'scope',
      'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly',
    );
    authUrl.searchParams.set('access_type', 'offline');
    authUrl.searchParams.set('prompt', 'consent');
    authUrl.searchParams.set('state', state);

    return res.status(200).json({ url: authUrl.toString() });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'INTERNAL_ERROR';
    if (msg === 'UNAUTHORIZED') return res.status(401).json({ error: 'UNAUTHORIZED' });
    if (msg === 'FIREBASE_ADMIN_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'CALENDAR_NOT_CONFIGURED' });
    }
    console.error('[Calendar auth-url error]', err);
    return res.status(500).json({ error: 'INTERNAL_ERROR' });
  }
}
