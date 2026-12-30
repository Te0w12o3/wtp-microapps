import type { VercelRequest, VercelResponse } from '@vercel/node';
import { adminDb, requireAuthUser } from '../_lib/firebaseAdmin.js';

type EmailKind = 'created' | 'deposit_confirmed' | 'rescheduled';

interface DepositConfigDoc {
  enabled?: boolean;
  alias?: string;
  cbu?: string;
  holderName?: string;
  instructions?: string;
}

function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatARS(amount: number): string {
  return `$${Math.round(amount || 0).toLocaleString('es-AR')}`;
}

function safeHex(color: unknown, fallback = '#2563EB'): string {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}

function normalizeWhatsAppDigits(raw: unknown): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  // Números locales argentinos (10 dígitos sin código país, ej. 1155554444 -> 5491155554444)
  if (digits.length === 10 && !digits.startsWith('54')) {
    return `549${digits}`;
  }
  // 0 + área + número (11 dígitos empezando en 0 -> 549 + sin el 0)
  if (digits.length === 11 && digits.startsWith('0')) {
    return `549${digits.slice(1)}`;
  }
  return digits;
}

async function sendBrevoWhatsApp(params: {
  apiKey: string;
  toPhone: string;
  clientName: string;
  businessName: string;
  serviceName: string;
  date: string;
  startTime: string;
  statusLabel: string;
}): Promise<boolean> {
  const senderNumber = process.env.BREVO_WHATSAPP_SENDER?.trim() || '';
  const templateRaw = process.env.BREVO_WHATSAPP_TEMPLATE_ID?.trim() || '';
  const templateId = Number(templateRaw);
  if (
    !senderNumber ||
    senderNumber.startsWith('PEGAR_AQUI') ||
    !templateRaw ||
    templateRaw.startsWith('PEGAR_AQUI') ||
    !Number.isFinite(templateId) ||
    templateId <= 0
  ) {
    return false;
  }

  const recipient = normalizeWhatsAppDigits(params.toPhone);
  if (recipient.length < 10) return false;

  const res = await fetch('https://api.brevo.com/v3/whatsapp/sendMessage', {
    method: 'POST',
    headers: {
      'api-key': params.apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      senderNumber: normalizeWhatsAppDigits(senderNumber),
      contactNumbers: [recipient],
      templateId,
      params: {
        CLIENT_NAME: params.clientName,
        BUSINESS_NAME: params.businessName,
        SERVICE_NAME: params.serviceName,
        DATE: params.date,
        TIME: `${params.startTime} hs`,
        STATUS: params.statusLabel,
      },
    }),
  });

  if (!res.ok) {
    console.error('[Brevo WhatsApp error]', res.status, await res.text());
    return false;
  }
  return true;
}

async function sendBrevoEmail(params: {
  apiKey: string;
  senderEmail: string;
  senderName: string;
  toEmail: string;
  toName?: string;
  replyToEmail?: string;
  subject: string;
  htmlContent: string;
}): Promise<boolean> {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': params.apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { email: params.senderEmail, name: params.senderName },
      to: [{ email: params.toEmail, name: params.toName || params.toEmail }],
      ...(params.replyToEmail ? { replyTo: { email: params.replyToEmail } } : {}),
      subject: params.subject,
      htmlContent: params.htmlContent,
    }),
  });

  if (!res.ok) {
    console.error('[Brevo send error]', res.status, await res.text());
    return false;
  }
  return true;
}

function renderEmailShell(accent: string, badge: string, title: string, intro: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F172A;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
    <div style="background:${accent};padding:20px 24px;color:#FFFFFF;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;">${escapeHtml(badge)}</div>
      <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">${escapeHtml(title)}</h1>
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.6;color:#334155;">
      <p style="margin:0 0 16px;">${intro}</p>
      ${bodyHtml}
    </div>
    <div style="padding:14px 24px;background:#F8FAFC;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;text-align:center;">
      Enviado automáticamente por <strong>WTP</strong>
    </div>
  </div>
</body>
</html>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  try {
    const apiKey = process.env.BREVO_API_KEY?.trim();
    const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
    const senderName = process.env.BREVO_SENDER_NAME?.trim() || 'WTP Turnos';

    if (!apiKey || apiKey.startsWith('PEGAR_AQUI') || !senderEmail || !senderEmail.includes('@')) {
      return res.status(200).json({ sent: false, reason: 'BREVO_NOT_CONFIGURED' });
    }
    if (apiKey.startsWith('xsmtpsib-')) {
      console.error('[Brevo config error] Se cargó una clave SMTP (xsmtpsib-) en lugar de una API Key (xkeysib-).');
      return res.status(200).json({ sent: false, reason: 'BREVO_WRONG_KEY_TYPE' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const appId = typeof body.appId === 'string' ? body.appId.trim() : '';
    const bookingId = typeof body.bookingId === 'string' ? body.bookingId.trim() : '';
    const kind: EmailKind =
      body.kind === 'deposit_confirmed'
        ? 'deposit_confirmed'
        : body.kind === 'rescheduled'
          ? 'rescheduled'
          : 'created';

    if (!appId || !bookingId) {
      return res.status(400).json({ error: 'MISSING_FIELDS' });
    }

    const db = adminDb();
    const bookingRef = db.collection('bookings').doc(bookingId);
    const [bookingSnap, appSnap] = await Promise.all([
      bookingRef.get(),
      db.collection('microapps').doc(appId).get(),
    ]);

    if (!bookingSnap.exists || !appSnap.exists) {
      return res.status(404).json({ error: 'NOT_FOUND' });
    }

    const booking = bookingSnap.data()!;
    const app = appSnap.data()!;

    if (booking.appId !== appId) {
      return res.status(403).json({ error: 'MISMATCH' });
    }

    const businessName = String(app.name || 'Tu Negocio');
    const accent = safeHex((app.theme as { primaryColor?: string } | undefined)?.primaryColor);
    const clientEmail = typeof booking.clientEmail === 'string' ? booking.clientEmail.trim() : '';
    const clientName = String(booking.clientName || 'Cliente');
    const serviceName = String(booking.serviceName || 'Turno');
    const dateStr = String(booking.date || '');
    const startTime = String(booking.startTime || '');
    const endTime = String(booking.endTime || '');
    const price = Number(booking.price || 0);
    const depositRequired = Boolean(booking.depositRequired);
    const depositAmount = Number(booking.depositAmount || 0);
    const location = typeof app.location === 'string' ? app.location.trim() : '';
    const whatsappDigits = String(app.whatsapp || '').replace(/\D/g, '');

    const summaryRows = `
      <table style="width:100%;border-collapse:collapse;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:16px;">
        <tr><td style="padding:10px 14px;color:#64748B;font-size:13px;">Servicio</td><td style="padding:10px 14px;text-align:right;font-weight:700;color:#0F172A;font-size:13px;">${escapeHtml(serviceName)}</td></tr>
        <tr><td style="padding:10px 14px;color:#64748B;font-size:13px;border-top:1px solid #E2E8F0;">Fecha y hora</td><td style="padding:10px 14px;text-align:right;font-weight:700;color:#0F172A;font-size:13px;border-top:1px solid #E2E8F0;">${escapeHtml(dateStr)} · ${escapeHtml(startTime)} a ${escapeHtml(endTime)} hs</td></tr>
        ${location ? `<tr><td style="padding:10px 14px;color:#64748B;font-size:13px;border-top:1px solid #E2E8F0;">Ubicación</td><td style="padding:10px 14px;text-align:right;font-weight:600;color:#0F172A;font-size:13px;border-top:1px solid #E2E8F0;">${escapeHtml(location)}</td></tr>` : ''}
        <tr><td style="padding:10px 14px;color:#64748B;font-size:13px;border-top:1px solid #E2E8F0;">Valor total</td><td style="padding:10px 14px;text-align:right;font-weight:700;color:#0F172A;font-size:13px;border-top:1px solid #E2E8F0;">${escapeHtml(formatARS(price))} ARS</td></tr>
        ${depositRequired && depositAmount > 0 ? `<tr><td style="padding:10px 14px;color:#92400E;font-weight:700;font-size:13px;border-top:1px solid #FDE68A;background:#FFFBEB;">Seña requerida</td><td style="padding:10px 14px;text-align:right;font-weight:800;color:#B45309;font-size:13px;border-top:1px solid #FDE68A;background:#FFFBEB;">${escapeHtml(formatARS(depositAmount))} ARS</td></tr>` : ''}
      </table>`;

    if (kind === 'deposit_confirmed') {
      if (booking.status !== 'confirmed' || !depositRequired || booking.depositEmailSent) {
        return res.status(200).json({ sent: false, skipped: true });
      }

      let ok = false;
      if (clientEmail) {
        const html = renderEmailShell(
          '#10B981',
          businessName,
          '¡Seña aprobada! Tu turno está confirmado',
          `Hola <strong>${escapeHtml(clientName)}</strong>, recibimos tu comprobante de seña y tu turno quedó 100% confirmado.`,
          summaryRows,
        );

        ok = await sendBrevoEmail({
          apiKey,
          senderEmail,
          senderName: `${businessName} (vía WTP)`,
          toEmail: clientEmail,
          toName: clientName,
          subject: `¡Turno confirmado! ${businessName} — ${dateStr} ${startTime} hs`,
          htmlContent: html,
        });
      }

      const whatsappSent = await sendBrevoWhatsApp({
        apiKey,
        toPhone: String(booking.clientPhone || ''),
        clientName,
        businessName,
        serviceName,
        date: dateStr,
        startTime,
        statusLabel: 'Seña aprobada — Turno confirmado',
      });

      if (ok || whatsappSent) {
        await bookingRef.update({ depositEmailSent: true });
      }
      return res.status(200).json({ sent: ok || whatsappSent, whatsappSent });
    }

    if (kind === 'rescheduled') {
      let authUser: { uid: string };
      try {
        authUser = await requireAuthUser(req);
      } catch {
        return res.status(401).json({ error: 'UNAUTHORIZED' });
      }
      if (app.ownerId !== authUser.uid) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }

      let ok = false;
      if (clientEmail) {
        const previousDate = typeof body.previousDate === 'string' ? body.previousDate.trim() : '';
        const previousStartTime = typeof body.previousStartTime === 'string' ? body.previousStartTime.trim() : '';
        const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 240) : '';

        const ownerSnap = await db.collection('users').doc(String(app.ownerId || '')).get();
        const ownerEmail =
          (typeof app.notificationEmail === 'string' && app.notificationEmail.trim()) ||
          (ownerSnap.exists && typeof ownerSnap.data()?.email === 'string' ? ownerSnap.data()!.email.trim() : '');

        const changeBanner = `
        <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:14px 16px;margin-bottom:16px;font-size:13px;color:#1E3A8A;">
          ${previousDate && previousStartTime ? `<div style="color:#64748B;text-decoration:line-through;margin-bottom:4px;">Horario anterior: ${escapeHtml(previousDate)} · ${escapeHtml(previousStartTime)} hs</div>` : ''}
          <div style="font-weight:800;font-size:14px;color:#1D4ED8;">Nuevo horario: ${escapeHtml(dateStr)} · ${escapeHtml(startTime)} a ${escapeHtml(endTime)} hs</div>
          ${reason ? `<div style="margin-top:8px;color:#334155;"><strong>Mensaje del profesional:</strong> ${escapeHtml(reason)}</div>` : ''}
        </div>`;

        const waReply = whatsappDigits
          ? `<a href="https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hola! Recibí el cambio de mi turno de ${serviceName} al ${dateStr} a las ${startTime} hs.`)}" style="display:inline-block;padding:11px 18px;background:#10B981;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;margin-right:8px;">Responder por WhatsApp</a>`
          : '';

        const html = renderEmailShell(
          accent,
          businessName,
          'Tu turno fue reprogramado',
          `Hola <strong>${escapeHtml(clientName)}</strong>, <strong>${escapeHtml(businessName)}</strong> actualizó la fecha u horario de tu turno.`,
          `${changeBanner}${summaryRows}
        ${waReply ? `<div style="margin-top:16px;">${waReply}</div>` : ''}`,
        );

        ok = await sendBrevoEmail({
          apiKey,
          senderEmail,
          senderName: `${businessName} (vía WTP)`,
          toEmail: clientEmail,
          toName: clientName,
          replyToEmail: ownerEmail || undefined,
          subject: `Cambio de horario en ${businessName} — Nuevo turno: ${dateStr} ${startTime} hs`,
          htmlContent: html,
        });
      }

      const whatsappSent = await sendBrevoWhatsApp({
        apiKey,
        toPhone: String(booking.clientPhone || ''),
        clientName,
        businessName,
        serviceName,
        date: dateStr,
        startTime,
        statusLabel: 'Horario reprogramado',
      });

      return res.status(200).json({ sent: ok || whatsappSent, whatsappSent });
    }

    // kind === 'created'
    if (booking.confirmationEmailSent) {
      return res.status(200).json({ sent: false, skipped: true });
    }

    const ownerSnap = await db.collection('users').doc(String(app.ownerId || '')).get();
    const ownerEmail =
      (typeof app.notificationEmail === 'string' && app.notificationEmail.trim()) ||
      (ownerSnap.exists && typeof ownerSnap.data()?.email === 'string' ? ownerSnap.data()!.email.trim() : '');

    const isPending = booking.status === 'pending_deposit';
    const depositCfg = (app.depositConfig ?? {}) as DepositConfigDoc;

    let clientSent = false;
    if (clientEmail) {
      const depositBlock = isPending
        ? `<div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:12px;padding:14px 16px;margin-bottom:16px;font-size:13px;color:#78350F;">
            <div style="font-weight:700;margin-bottom:6px;">Datos para transferir la seña (${escapeHtml(formatARS(depositAmount))} ARS)</div>
            ${depositCfg.holderName ? `<div><strong>Titular:</strong> ${escapeHtml(depositCfg.holderName)}</div>` : ''}
            ${depositCfg.alias ? `<div><strong>Alias:</strong> <code>${escapeHtml(depositCfg.alias)}</code></div>` : ''}
            ${depositCfg.cbu ? `<div><strong>CBU / CVU:</strong> <code>${escapeHtml(depositCfg.cbu)}</code></div>` : ''}
            ${depositCfg.instructions ? `<div style="margin-top:6px;">${escapeHtml(depositCfg.instructions)}</div>` : ''}
          </div>`
        : '';

      const waText = isPending
        ? `Hola! Reservé un turno de ${serviceName} para el ${dateStr} a las ${startTime} hs. Mi nombre es ${clientName}. Te envío el comprobante de la seña (${formatARS(depositAmount)} ARS).`
        : `Hola! Reservé un turno de ${serviceName} para el ${dateStr} a las ${startTime} hs. Mi nombre es ${clientName}.`;
      const waButton = whatsappDigits
        ? `<a href="https://wa.me/${whatsappDigits}?text=${encodeURIComponent(waText)}" style="display:inline-block;padding:11px 18px;background:#10B981;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;margin-right:8px;">${isPending ? 'Enviar comprobante por WhatsApp' : 'Escribir por WhatsApp'}</a>`
        : '';

      const clientHtml = renderEmailShell(
        isPending ? '#D97706' : accent,
        businessName,
        isPending ? 'Turno pre-reservado — Falta la seña' : '¡Turno confirmado!',
        isPending
          ? `Hola <strong>${escapeHtml(clientName)}</strong>, reservamos tu horario. Transferí la seña y enviá el comprobante para confirmarlo.`
          : `Hola <strong>${escapeHtml(clientName)}</strong>, tu turno en <strong>${escapeHtml(businessName)}</strong> quedó confirmado.`,
        `${summaryRows}${depositBlock}
        ${waButton ? `<div style="margin-top:16px;">${waButton}</div>` : ''}`,
      );

      clientSent = await sendBrevoEmail({
        apiKey,
        senderEmail,
        senderName: `${businessName} (vía WTP)`,
        toEmail: clientEmail,
        toName: clientName,
        replyToEmail: ownerEmail || undefined,
        subject: isPending
          ? `Pre-reserva en ${businessName} — ${dateStr} ${startTime} hs (Falta seña)`
          : `Turno confirmado en ${businessName} — ${dateStr} ${startTime} hs`,
        htmlContent: clientHtml,
      });
    }

    let ownerSent = false;
    if (ownerEmail) {
      const appUrl = (process.env.APP_URL || '').replace(/\/+$/, '');
      const clientPhoneDigits = String(booking.clientPhone || '').replace(/\D/g, '');
      const ownerHtml = renderEmailShell(
        accent,
        `${businessName} · Agenda WTP`,
        isPending ? 'Nueva reserva pendiente de seña' : 'Nuevo turno confirmado',
        `<strong>${escapeHtml(clientName)}</strong> reservó un turno desde tu página pública.`,
        `${summaryRows}
        <div style="font-size:13px;color:#334155;margin-bottom:16px;">
          <div><strong>WhatsApp:</strong> ${escapeHtml(booking.clientPhone)}</div>
          ${clientEmail ? `<div><strong>Email:</strong> ${escapeHtml(clientEmail)}</div>` : ''}
          ${booking.notes ? `<div><strong>Nota:</strong> ${escapeHtml(booking.notes)}</div>` : ''}
        </div>
        <div>
          ${clientPhoneDigits ? `<a href="https://wa.me/${clientPhoneDigits}" style="display:inline-block;padding:10px 16px;background:#10B981;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;margin-right:8px;">Escribir al cliente</a>` : ''}
          ${appUrl ? `<a href="${escapeHtml(`${appUrl}/app/${appId}`)}" style="display:inline-block;padding:10px 16px;background:${accent};color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;">Abrir Agenda</a>` : ''}
        </div>`,
      );

      ownerSent = await sendBrevoEmail({
        apiKey,
        senderEmail,
        senderName,
        toEmail: ownerEmail,
        replyToEmail: clientEmail || undefined,
        subject: `${isPending ? '[Pendiente seña] ' : ''}Nuevo turno: ${clientName} (${dateStr} ${startTime} hs)`,
        htmlContent: ownerHtml,
      });
    }

    const whatsappSent = await sendBrevoWhatsApp({
      apiKey,
      toPhone: String(booking.clientPhone || ''),
      clientName,
      businessName,
      serviceName,
      date: dateStr,
      startTime,
      statusLabel: isPending ? 'Pre-reservado (falta seña)' : 'Confirmado',
    });

    if (clientSent || ownerSent || whatsappSent) {
      await bookingRef.update({ confirmationEmailSent: true });
    }

    return res
      .status(200)
      .json({ sent: clientSent || ownerSent || whatsappSent, clientSent, ownerSent, whatsappSent });
  } catch (err) {
    console.error('[send-confirmation error]', err);
    return res.status(200).json({ sent: false });
  }
}
