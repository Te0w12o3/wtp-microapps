import {
  collection,
  getDocs,
  query,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { BillingCycle } from '../config/plans';

export interface PaymentRecord {
  id: string;
  userId: string;
  plan: 'pro' | 'studio';
  billingCycle: BillingCycle;
  amount: number;
  currency: 'ARS';
  provider: 'mercadopago_sandbox' | 'card_sandbox' | 'mercadopago';
  status: 'approved' | 'pending';
  createdAt?: Timestamp;
}

export async function startMercadoPagoCheckout(input: {
  planId: 'pro' | 'studio';
  billingCycle: BillingCycle;
}): Promise<{ checkoutUrl: string; initPoint: string; sandboxInitPoint: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('AUTH_REQUIRED');
  }
  const idToken = await currentUser.getIdToken();

  const res = await fetch('/api/mp/create-preference', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(input),
  });

  if (res.status === 404 || res.status === 503) {
    throw new Error('MP_NOT_CONFIGURED');
  }

  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    if (errData.error === 'MP_NOT_CONFIGURED') {
      throw new Error('MP_NOT_CONFIGURED');
    }
    throw new Error('MP_CHECKOUT_ERROR');
  }

  return (await res.json()) as { checkoutUrl: string; initPoint: string; sandboxInitPoint: string };
}

export async function getUserPayments(uid: string): Promise<PaymentRecord[]> {
  const q = query(collection(db, 'payments'), where('userId', '==', uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}
