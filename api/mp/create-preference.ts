import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAppUrl, requireAuthUser } from '../_lib/firebaseAdmin.js';

const PLANS_PRICING = {
  pro: {
    name: 'Plan Profesional WTP',
    monthly: 9900,
    annual: 95040,
  },
  studio: {
    name: 'Plan Estudio WTP',
    monthly: 24900,
    annual: 239040,
  },
} as const;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const mpToken = process.env.MP_ACCESS_TOKEN?.trim();
  if (!mpToken || mpToken.startsWith('PEGAR_AQUI')) {
    return res.status(503).json({
      error: 'MP_NOT_CONFIGURED',
      message: 'Falta configurar MP_ACCESS_TOKEN en las variables de entorno del servidor.',
    });
  }

  try {
    const user = await requireAuthUser(req);
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const planId = body.planId === 'studio' ? 'studio' : body.planId === 'pro' ? 'pro' : null;
    const billingCycle = body.billingCycle === 'annual' ? 'annual' : 'monthly';

    if (!planId) {
      return res.status(400).json({ error: 'INVALID_PLAN' });
    }

    const plan = PLANS_PRICING[planId];
    const unitPrice = billingCycle === 'annual' ? plan.annual : plan.monthly;
    const appUrl = getAppUrl(req);
    const externalReference = JSON.stringify({
      uid: user.uid,
      planId,
      billingCycle,
    });

    const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mpToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: [
          {
            id: `wtp_${planId}_${billingCycle}`,
            title: `${plan.name} (${billingCycle === 'annual' ? 'Anual -20%' : 'Mensual'})`,
            quantity: 1,
            currency_id: 'ARS',
            unit_price: unitPrice,
          },
        ],
        payer: user.email ? { email: user.email } : undefined,
        external_reference: externalReference,
        notification_url: `${appUrl}/api/mp/webhook`,
        back_urls: {
          success: `${appUrl}/dashboard?activated=1`,
          pending: `${appUrl}/checkout?status=pending&plan=${planId}&cycle=${billingCycle}`,
          failure: `${appUrl}/checkout?status=failure&plan=${planId}&cycle=${billingCycle}`,
        },
        auto_return: 'approved',
        statement_descriptor: 'WTP MICROAPPS',
      }),
    });

    if (!mpResponse.ok) {
      const text = await mpResponse.text();
      console.error('[MP create-preference]', mpResponse.status, text);
      return res.status(502).json({ error: 'MP_UPSTREAM_ERROR' });
    }

    const data = (await mpResponse.json()) as {
      id: string;
      init_point: string;
      sandbox_init_point: string;
    };

    const checkoutUrl = mpToken.startsWith('TEST-') ? data.sandbox_init_point : data.init_point;

    return res.status(200).json({
      preferenceId: data.id,
      checkoutUrl,
      initPoint: data.init_point,
      sandboxInitPoint: data.sandbox_init_point,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'INTERNAL_ERROR';
    if (msg === 'UNAUTHORIZED') {
      return res.status(401).json({ error: 'UNAUTHORIZED' });
    }
    if (msg === 'FIREBASE_ADMIN_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'MP_NOT_CONFIGURED' });
    }
    console.error('[MP create-preference error]', err);
    return res.status(500).json({ error: 'INTERNAL_ERROR' });
  }
}
