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
    tagline: 'Ideal para probar tu agenda online y recibir tus primeros turnos.',
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    annualTotal: 0,
    currency: 'ARS',
    ctaLabel: 'Empezar gratis',
    maxApps: 1,
    maxAppsLabel: '1 página de turnos activa',
    features: [
      { label: '1 página de turnos con tu enlace propio', included: true },
      { label: 'Logo, foto de portada y colores editables', included: true },
      { label: 'Horarios cortados y descanso entre turnos', included: true },
      { label: 'Confirmaciones automáticas por mail', included: true },
      { label: `Sin marca de ${BRAND_NAME} al pie de tu página`, included: false },
    ],
  },
  pro: {
    id: 'pro',
    name: 'Profesional',
    eyebrow: 'El más elegido',
    tagline: 'Todo lo que necesitás para trabajar a agenda llena y sin mensajes.',
    monthlyPrice: 9900,
    annualMonthlyPrice: 7920,
    annualTotal: 95040,
    currency: 'ARS',
    highlighted: true,
    badge: 'Más elegido',
    ctaLabel: 'Elegir Profesional',
    maxApps: 999,
    maxAppsLabel: 'Páginas de turnos ilimitadas',
    features: [
      { label: 'Turnos y páginas ilimitadas', included: true },
      { label: 'Sincronización automática con Google Calendar', included: true },
      { label: 'Seña opcional por transferencia (Alias / CBU)', included: true },
      { label: 'Reprogramación de turnos con aviso por mail', included: true },
      { label: `Sin marca de ${BRAND_NAME} en tu página`, included: true },
      { label: 'Soporte directo por WhatsApp', included: true },
    ],
  },
  studio: {
    id: 'studio',
    name: 'Estudio',
    eyebrow: 'Equipos y locales',
    tagline: 'Para salones, consultorios o centros con varios profesionales o sucursales.',
    monthlyPrice: 24900,
    annualMonthlyPrice: 19920,
    annualTotal: 239040,
    currency: 'ARS',
    ctaLabel: 'Elegir Estudio',
    maxApps: 999,
    maxAppsLabel: 'Hasta 5 profesionales o sucursales',
    features: [
      { label: 'Hasta 5 profesionales o sucursales', included: true },
      { label: 'Cada agenda sincronizada con su propio Calendar', included: true },
      { label: 'Panel centralizado para administrar todo el equipo', included: true },
      { label: 'Configuración inicial asistida 1-a-1', included: true },
      { label: 'Soporte prioritario por WhatsApp', included: true },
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
