import type { VercelRequest, VercelResponse } from '@vercel/node';
import { adminDb, requireAuthUser } from '../_lib/firebaseAdmin.js';
import { getValidCalendarAccessToken } from '../_lib/googleOAuth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const appId = typeof body.appId === 'string' ? body.appId.trim() : '';
    const bookingId = typeof body.bookingId === 'string' ? body.bookingId.trim() : '';
    const mode = body.mode === 'update' ? 'update' : 'create';

    if (!appId || !bookingId) {
      return res.status(400).json({ error: 'MISSING_FIELDS' });
    }

    const db = adminDb();
    const bookingRef = db.collection('bookings').doc(bookingId);
    const bookingSnap = await bookingRef.get();
    if (!bookingSnap.exists) {
      return res.status(404).json({ error: 'BOOKING_NOT_FOUND' });
    }

    const booking = bookingSnap.data()!;
    if (booking.appId !== appId) {
      return res.status(403).json({ error: 'MISMATCH' });
    }

    if (mode === 'update') {
      try {
        const user = await requireAuthUser(req);
        if (booking.ownerId !== user.uid) {
          return res.status(403).json({ error: 'FORBIDDEN' });
        }
      } catch {
        return res.status(401).json({ error: 'UNAUTHORIZED' });
      }
      if (!booking.calendarEventId) {
        return res.status(200).json({ synced: false, skipped: true });
      }
      const accessToken = await getValidCalendarAccessToken(appId);
      if (!accessToken) {
        return res.status(200).json({ synced: false, reason: 'CALENDAR_NOT_CONNECTED' });
      }
      const patchRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(String(booking.calendarEventId))}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            start: {
              dateTime: `${booking.date}T${booking.startTime}:00-03:00`,
              timeZone: 'America/Argentina/Buenos_Aires',
            },
            end: {
              dateTime: `${booking.date}T${booking.endTime}:00-03:00`,
              timeZone: 'America/Argentina/Buenos_Aires',
            },
          }),
        },
      );
      return res.status(200).json({ synced: patchRes.ok, eventId: booking.calendarEventId });
    }

    if (booking.calendarEventId) {
      return res.status(200).json({ skipped: true, eventId: booking.calendarEventId ?? null });
    }

    const accessToken = await getValidCalendarAccessToken(appId);
    if (!accessToken) {
      return res.status(200).json({ synced: false, reason: 'CALENDAR_NOT_CONNECTED' });
    }

    const cleanPhone = String(booking.clientPhone || '').replace(/\D/g, '');
    const isPendingDeposit = booking.status === 'pending_deposit';
    const description = [
      isPendingDeposit ? `Estado: PENDIENTE DE SEÑA ($${Number(booking.depositAmount || 0).toLocaleString('es-AR')} ARS)` : '',
      `Cliente: ${booking.clientName}`,
      `Teléfono / WhatsApp: ${booking.clientPhone}`,
      booking.clientEmail ? `Email: ${booking.clientEmail}` : '',
      cleanPhone ? `Chat directo: https://wa.me/${cleanPhone}` : '',
      booking.notes ? `Nota: ${booking.notes}` : '',
      'Agendado automáticamente desde WTP',
    ]
      .filter(Boolean)
      .join('\n');

    const eventRes = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: `${isPendingDeposit ? '⏳ [Pendiente seña] ' : ''}${booking.serviceName} — ${booking.clientName}`,
          description,
          start: {
            dateTime: `${booking.date}T${booking.startTime}:00-03:00`,
            timeZone: 'America/Argentina/Buenos_Aires',
          },
          end: {
            dateTime: `${booking.date}T${booking.endTime}:00-03:00`,
            timeZone: 'America/Argentina/Buenos_Aires',
          },
        }),
      },
    );

    if (!eventRes.ok) {
      console.error('[Calendar create-event]', eventRes.status, await eventRes.text());
      return res.status(200).json({ synced: false });
    }

    const created = (await eventRes.json()) as { id: string };
    await bookingRef.update({ calendarEventId: created.id });

    return res.status(200).json({ synced: true, eventId: created.id });
  } catch (err) {
    console.error('[Calendar create-event error]', err);
    return res.status(200).json({ synced: false });
  }
}
