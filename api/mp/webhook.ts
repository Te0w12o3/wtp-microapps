import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '../_lib/firebaseAdmin.js';

interface MpPaymentPayload {
  id: number;
  status: string;
  transaction_amount: number;
  currency_id: string;
  external_reference?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const mpToken = process.env.MP_ACCESS_TOKEN?.trim();
  if (!mpToken || mpToken.startsWith('PEGAR_AQUI')) {
    return res.status(200).json({ ignored: true, reason: 'MP_NOT_CONFIGURED' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const topic = (req.query.type || req.query.topic || body.type || body.topic || '') as string;
    const paymentId =
      (req.query['data.id'] as string) ||
      (req.query.id as string) ||
      (body?.data?.id ? String(body.data.id) : '') ||
      (body?.id ? String(body.id) : '');

    if (!paymentId || (topic && topic !== 'payment')) {
      return res.status(200).json({ received: true });
    }

    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Bearer ${mpToken}` },
    });

    if (!mpRes.ok) {
      console.error('[MP webhook fetch payment]', mpRes.status);
      return res.status(200).json({ received: true });
    }

    const payment = (await mpRes.json()) as MpPaymentPayload;
    if (payment.status !== 'approved' || !payment.external_reference) {
      return res.status(200).json({ received: true, status: payment.status });
    }

    const meta = JSON.parse(payment.external_reference) as {
      uid?: string;
      planId?: 'pro' | 'studio';
      billingCycle?: 'monthly' | 'annual';
    };

    if (!meta.uid || (meta.planId !== 'pro' && meta.planId !== 'studio')) {
      return res.status(200).json({ received: true, invalidReference: true });
    }

    const billingCycle = meta.billingCycle === 'annual' ? 'annual' : 'monthly';
    const db = adminDb();
    const docId = `mp_${payment.id}`;
    const paymentRef = db.collection('payments').doc(docId);

    const existing = await paymentRef.get();
    if (!existing.exists) {
      await paymentRef.set({
        userId: meta.uid,
        plan: meta.planId,
        billingCycle,
        amount: payment.transaction_amount,
        currency: payment.currency_id === 'USD' ? 'USD' : 'ARS',
        provider: 'mercadopago',
        status: 'approved',
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    await db.collection('users').doc(meta.uid).set(
      {
        plan: meta.planId,
        billingCycle,
        subscriptionStatus: 'active',
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[MP webhook error]', err);
    return res.status(500).json({ error: 'WEBHOOK_ERROR' });
  }
}
