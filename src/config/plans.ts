import { BRAND_NAME } from './brand';

export type PlanId = 'free' | 'pro' | 'studio';
export type BillingCycle = 'monthly' | 'annual';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  eyebrow: string;
  tagline: string;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  annualTotal: number;
  currency: 'ARS';
  highlighted?: boolean;
  badge?: string;
  ctaLabel: string;
  maxApps: number;
  maxAppsLabel: string;
  features: { label: string; included: boolean }[];
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Inicial',
    eyebrow: 'Para empezar',
    tagline: 'Para profesionales independientes que dan sus primeros pasos digitales.',
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    annualTotal: 0,
    currency: 'ARS',
    ctaLabel: 'Empezar gratis',
    maxApps: 1,
    maxAppsLabel: '1 micro-app activa',
    features: [
      { label: '1 micro-app activa', included: true },
      { label: 'Hasta 20 turnos por mes', included: true },
      { label: 'Recordatorios básicos por correo', included: true },
      { label: 'Sincronización bidireccional Google Calendar', included: false },
      { label: 'Cobro de señas automatizado', included: false },
    ],
  },
  pro: {
    id: 'pro',
    name: 'Profesional',
    eyebrow: 'El estándar profesional',
    tagline: 'La solución completa para profesionales con agenda activa y automatización total.',
    monthlyPrice: 9900,
    annualMonthlyPrice: 7920,
    annualTotal: 95040,
    currency: 'ARS',
    highlighted: true,
    badge: 'Más elegido',
    ctaLabel: 'Elegir Profesional',
    maxApps: 999,
    maxAppsLabel: 'Micro-apps ilimitadas',
    features: [
      { label: 'Micro-apps ilimitadas activas', included: true },
      { label: 'Turnos y reservas ilimitadas', included: true },
      { label: 'Sincronización Google Calendar en tiempo real', included: true },
      { label: `Sin marca de agua de ${BRAND_NAME}`, included: true },
      { label: 'Cobro de señas y depósitos integrado', included: true },
      { label: 'Soporte prioritario por WhatsApp directo', included: true },
    ],
  },
  studio: {
    id: 'studio',
    name: 'Estudio',
    eyebrow: 'Equipos y clínicas',
    tagline: 'Para consultorios, clínicas o salones con múltiples profesionales o sedes.',
    monthlyPrice: 24900,
    annualMonthlyPrice: 19920,
    annualTotal: 239040,
    currency: 'ARS',
    ctaLabel: 'Elegir Estudio',
    maxApps: 999,
    maxAppsLabel: 'Hasta 5 profesionales o sedes',
    features: [
      { label: 'Hasta 5 profesionales o sedes', included: true },
      { label: 'Múltiples agendas independientes sincronizadas', included: true },
      { label: 'Panel administrativo y métricas consolidadas', included: true },
      { label: 'Sesión de onboarding y setup asistido (1-a-1)', included: true },
      { label: 'Soporte telefónico y WhatsApp 24/7', included: true },
    ],
  },
};

export const PLAN_LIST: PlanDefinition[] = [PLANS.free, PLANS.pro, PLANS.studio];

export function formatARS(amount: number): string {
  return `$${amount.toLocaleString('es-AR')}`;
}

export function isPaidPlan(plan: string | null): plan is 'pro' | 'studio' {
  return plan === 'pro' || plan === 'studio';
}

export function normalizePlan(plan: string | null): PlanId {
  if (plan === 'pro' || plan === 'studio' || plan === 'free') return plan;
  return 'free';
}

export function normalizeCycle(cycle: string | null): BillingCycle {
  return cycle === 'annual' ? 'annual' : 'monthly';
}
