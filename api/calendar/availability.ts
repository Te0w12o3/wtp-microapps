import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getValidCalendarAccessToken } from '../_lib/googleOAuth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const appId = typeof req.query.appId === 'string' ? req.query.appId.trim() : '';
  const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';

  if (!appId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'INVALID_PARAMS' });
  }

  try {
    const accessToken = await getValidCalendarAccessToken(appId);
    if (!accessToken) {
      return res.status(200).json({ connected: false, busy: [] });
    }

    const timeMin = `${date}T00:00:00-03:00`;
    const timeMax = `${date}T23:59:59-03:00`;

    const fbRes = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        timeMin,
        timeMax,
        timeZone: 'America/Argentina/Buenos_Aires',
        items: [{ id: 'primary' }],
      }),
    });

    if (!fbRes.ok) {
      console.error('[Calendar freeBusy]', fbRes.status, await fbRes.text());
      return res.status(200).json({ connected: false, busy: [] });
    }

    const fbData = (await fbRes.json()) as {
      calendars?: { primary?: { busy?: { start: string; end: string }[] } };
    };

    const busy = fbData.calendars?.primary?.busy ?? [];
    return res.status(200).json({ connected: true, busy });
  } catch {
    return res.status(200).json({ connected: false, busy: [] });
  }
}
