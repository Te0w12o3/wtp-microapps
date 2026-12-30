import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { PlanId } from '../config/plans';
import { db } from '../lib/firebase';
import { DEFAULT_THEME, normalizeTheme, type MicroAppTheme } from '../utils/themeColors';

export type MicroAppType = 'appointments' | 'quotes' | 'deposits';

export interface AppointmentService {
  id: string;
  name: string;
  durationMin: number;
  price: number;
}

export interface TimeBlock {
  start: string;
  end: string;
}

export interface DaySchedule {
  enabled: boolean;
  ranges: TimeBlock[];
  start?: string;
  end?: string;
}

export type WeeklySchedule = Record<'0' | '1' | '2' | '3' | '4' | '5' | '6', DaySchedule>;
export type DateScheduleOverrides = Record<string, DaySchedule>;

export interface DepositConfig {
  enabled: boolean;
  type: 'percentage' | 'fixed';
  value: number;
  alias: string;
  cbu: string;
  holderName: string;
  instructions: string;
}

export interface MicroAppItem {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  type: MicroAppType;
  status: 'draft' | 'active' | 'paused';
  description?: string;
  whatsapp?: string;
  notificationEmail?: string;
  bufferMinutes?: number;
  services?: AppointmentService[];
  weeklySchedule?: WeeklySchedule;
  blockedDates?: string[];
  dateOverrides?: DateScheduleOverrides;
  calendarConnected?: boolean;
  depositConfig?: DepositConfig;
  logoUrl?: string;
  coverUrl?: string;
  location?: string;
  instagram?: string;
  theme?: MicroAppTheme;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const DEFAULT_DEPOSIT_CONFIG: DepositConfig = {
  enabled: false,
  type: 'percentage',
  value: 30,
  alias: '',
  cbu: '',
  holderName: '',
  instructions: 'Transferí la seña y enviá el comprobante por WhatsApp para confirmar tu turno.',
};

export function normalizeDepositConfig(raw?: Partial<DepositConfig>): DepositConfig {
  const type = raw?.type === 'fixed' ? 'fixed' : 'percentage';
  const rawVal = Number(raw?.value);
  const value = Number.isFinite(rawVal)
    ? type === 'percentage'
      ? Math.max(1, Math.min(100, Math.round(rawVal)))
      : Math.max(0, Math.min(10_000_000, Math.round(rawVal)))
    : DEFAULT_DEPOSIT_CONFIG.value;
  return {
    enabled: Boolean(raw?.enabled),
    type,
    value,
    alias: (raw?.alias ?? '').trim().slice(0, 80),
    cbu: (raw?.cbu ?? '').trim().slice(0, 30),
    holderName: (raw?.holderName ?? '').trim().slice(0, 80),
    instructions: (raw?.instructions ?? DEFAULT_DEPOSIT_CONFIG.instructions).trim().slice(0, 240),
  };
}

export function calculateDepositAmount(servicePrice: number, cfg?: DepositConfig): number {
  if (!cfg?.enabled) return 0;
  const safePrice = Math.max(0, Number(servicePrice) || 0);
  if (cfg.type === 'percentage') {
    const pct = Math.max(1, Math.min(100, cfg.value || 0));
    return Math.round((safePrice * pct) / 100);
  }
  const fixed = Math.max(0, Math.round(cfg.value || 0));
  return safePrice > 0 ? Math.min(safePrice, fixed) : fixed;
}

export const DAY_LABELS: { key: keyof WeeklySchedule; label: string; short: string }[] = [
  { key: '1', label: 'Lunes', short: 'LUN' },
  { key: '2', label: 'Martes', short: 'MAR' },
  { key: '3', label: 'Miércoles', short: 'MIÉ' },
  { key: '4', label: 'Jueves', short: 'JUE' },
  { key: '5', label: 'Viernes', short: 'VIE' },
  { key: '6', label: 'Sábado', short: 'SÁB' },
  { key: '0', label: 'Domingo', short: 'DOM' },
];

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = {
  '0': { enabled: false, ranges: [{ start: '09:00', end: '13:00' }] },
  '1': {
    enabled: true,
    ranges: [
      { start: '09:00', end: '13:00' },
      { start: '15:00', end: '19:00' },
    ],
  },
  '2': {
    enabled: true,
    ranges: [
      { start: '09:00', end: '13:00' },
      { start: '15:00', end: '19:00' },
    ],
  },
  '3': {
    enabled: true,
    ranges: [
      { start: '09:00', end: '13:00' },
      { start: '15:00', end: '19:00' },
    ],
  },
  '4': {
    enabled: true,
    ranges: [
      { start: '09:00', end: '13:00' },
      { start: '15:00', end: '19:00' },
    ],
  },
  '5': {
    enabled: true,
    ranges: [
      { start: '09:00', end: '13:00' },
      { start: '15:00', end: '19:00' },
    ],
  },
  '6': { enabled: true, ranges: [{ start: '09:00', end: '13:00' }] },
};

const TIME_RE = /^[0-9]{2}:[0-9]{2}$/;
const ISO_DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function normalizeDateOverrides(raw?: Record<string, Partial<DaySchedule>>): DateScheduleOverrides {
  if (!raw || typeof raw !== 'object') return {};
  const result: DateScheduleOverrides = {};
  const keys = Object.keys(raw)
    .filter((k) => ISO_DATE_RE.test(k))
    .sort()
    .slice(0, 120);
  for (const k of keys) {
    const entry = raw[k];
    if (!entry) continue;
    const enabled = Boolean(entry.enabled);
    const validRanges = Array.isArray(entry.ranges)
      ? entry.ranges
          .filter((r) => r && TIME_RE.test(r.start) && TIME_RE.test(r.end))
          .slice(0, 6)
          .map((r) => ({ start: r.start, end: r.end }))
      : [];
    result[k] = {
      enabled,
      ranges: enabled
        ? validRanges.length > 0
          ? validRanges
          : [{ start: '09:00', end: '13:00' }]
        : validRanges,
    };
  }
  return result;
}

export function normalizeDaySchedule(
  raw: Partial<DaySchedule> | undefined,
  fallback: DaySchedule,
): DaySchedule {
  if (!raw) return { enabled: fallback.enabled, ranges: fallback.ranges.map((r) => ({ ...r })) };

  let ranges: TimeBlock[] = [];
  if (Array.isArray(raw.ranges) && raw.ranges.length > 0) {
    ranges = raw.ranges
      .filter((r) => r && TIME_RE.test(r.start) && TIME_RE.test(r.end))
      .slice(0, 6)
      .map((r) => ({ start: r.start, end: r.end }));
  } else if (raw.start && raw.end && TIME_RE.test(raw.start) && TIME_RE.test(raw.end)) {
    ranges = [{ start: raw.start, end: raw.end }];
  }

  if (ranges.length === 0) {
    ranges = fallback.ranges.map((r) => ({ ...r }));
  }

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    ranges,
  };
}

export function normalizeWeeklySchedule(raw?: Partial<WeeklySchedule>): WeeklySchedule {
  const keys: (keyof WeeklySchedule)[] = ['0', '1', '2', '3', '4', '5', '6'];
  const result = {} as WeeklySchedule;
  for (const k of keys) {
    result[k] = normalizeDaySchedule(raw?.[k], DEFAULT_WEEKLY_SCHEDULE[k]);
  }
  return result;
}

export const DEFAULT_SERVICES: AppointmentService[] = [
  {
    id: 'srv-inicial-1',
    name: 'Sesión de Masaje Descontracturante',
    durationMin: 60,
    price: 25000,
  },
];

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function createMicroApp(input: {
  ownerId: string;
  ownerPlan: PlanId;
  name: string;
  slug: string;
  type: MicroAppType;
}): Promise<MicroAppItem> {
  const cleanName = input.name.trim().slice(0, 80);
  const cleanSlug = sanitizeSlug(input.slug);

  if (cleanName.length < 2) {
    throw new Error('El nombre del negocio debe tener al menos 2 caracteres.');
  }
  if (cleanSlug.length < 3) {
    throw new Error(
      'El enlace personalizado debe tener al menos 3 caracteres válidos (letras, números o guiones).',
    );
  }

  const slugRef = doc(db, 'slugs', cleanSlug);
  const slugSnap = await getDoc(slugRef);
  if (slugSnap.exists()) {
    throw new Error('Ese enlace personalizado ya está en uso. Elegí otro nombre.');
  }

  const appRef = doc(collection(db, 'microapps'));
  const baseConfig = {
    description: 'Turnos online con confirmación inmediata.',
    whatsapp: '',
    bufferMinutes: 15,
    services: DEFAULT_SERVICES,
    weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
    blockedDates: [] as string[],
    dateOverrides: {} as DateScheduleOverrides,
    calendarConnected: false,
    depositConfig: DEFAULT_DEPOSIT_CONFIG,
    logoUrl: '',
    coverUrl: '',
    location: '',
    instagram: '',
    theme: DEFAULT_THEME,
  };

  await setDoc(appRef, {
    ownerId: input.ownerId,
    name: cleanName,
    slug: cleanSlug,
    type: input.type,
    status: 'active',
    notificationEmail: '',
    ...baseConfig,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await setDoc(slugRef, {
    slug: cleanSlug,
    appId: appRef.id,
    ownerId: input.ownerId,
    name: cleanName,
    ownerPlan: input.ownerPlan,
    status: 'active',
    ...baseConfig,
    updatedAt: serverTimestamp(),
  });

  return {
    id: appRef.id,
    ownerId: input.ownerId,
    name: cleanName,
    slug: cleanSlug,
    type: input.type,
    status: 'active',
    ...baseConfig,
  };
}

export async function getUserMicroApps(ownerId: string): Promise<MicroAppItem[]> {
  const q = query(collection(db, 'microapps'), where('ownerId', '==', ownerId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<MicroAppItem, 'id'>) }))
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function getMicroAppById(appId: string): Promise<MicroAppItem | null> {
  const snap = await getDoc(doc(db, 'microapps', appId));
  if (!snap.exists()) return null;
  const data = snap.data() as Omit<MicroAppItem, 'id'>;
  return {
    id: snap.id,
    ...data,
    description: data.description ?? '',
    whatsapp: data.whatsapp ?? '',
    notificationEmail: data.notificationEmail ?? '',
    bufferMinutes: data.bufferMinutes ?? 15,
    services: data.services ?? DEFAULT_SERVICES,
    weeklySchedule: normalizeWeeklySchedule(data.weeklySchedule),
    blockedDates: data.blockedDates ?? [],
    dateOverrides: normalizeDateOverrides(data.dateOverrides),
    calendarConnected: data.calendarConnected ?? false,
    depositConfig: normalizeDepositConfig(data.depositConfig),
    logoUrl: data.logoUrl ?? '',
    coverUrl: data.coverUrl ?? '',
    location: data.location ?? '',
    instagram: data.instagram ?? '',
    theme: normalizeTheme(data.theme),
  };
}

export async function updateMicroAppConfig(
  appId: string,
  slug: string,
  ownerPlan: PlanId,
  partial: {
    name: string;
    description: string;
    whatsapp: string;
    notificationEmail?: string;
    bufferMinutes: number;
    services: AppointmentService[];
    weeklySchedule: WeeklySchedule;
    blockedDates: string[];
    dateOverrides?: DateScheduleOverrides;
    status: 'draft' | 'active' | 'paused';
    depositConfig?: DepositConfig;
    logoUrl?: string;
    coverUrl?: string;
    location?: string;
    instagram?: string;
    theme?: MicroAppTheme;
  },
): Promise<void> {
  const cleanName = partial.name.trim().slice(0, 80);
  if (cleanName.length < 2) {
    throw new Error('El nombre del negocio debe tener al menos 2 caracteres.');
  }

  const publicPartial = {
    name: cleanName,
    description: partial.description.trim().slice(0, 300),
    whatsapp: partial.whatsapp.trim().slice(0, 25),
    bufferMinutes: Math.max(0, Math.min(120, Math.round(partial.bufferMinutes))),
    services: partial.services,
    weeklySchedule: normalizeWeeklySchedule(partial.weeklySchedule),
    blockedDates: partial.blockedDates,
    ...(partial.dateOverrides !== undefined
      ? { dateOverrides: normalizeDateOverrides(partial.dateOverrides) }
      : {}),
    status: partial.status,
    ...(partial.depositConfig !== undefined
      ? { depositConfig: normalizeDepositConfig(partial.depositConfig) }
      : {}),
    ...(partial.logoUrl !== undefined ? { logoUrl: partial.logoUrl.trim().slice(0, 150000) } : {}),
    ...(partial.coverUrl !== undefined ? { coverUrl: partial.coverUrl.trim().slice(0, 300000) } : {}),
    ...(partial.location !== undefined ? { location: partial.location.trim().slice(0, 120) } : {}),
    ...(partial.instagram !== undefined ? { instagram: partial.instagram.trim().slice(0, 60) } : {}),
    ...(partial.theme !== undefined ? { theme: normalizeTheme(partial.theme) } : {}),
    updatedAt: serverTimestamp(),
  };

  const privatePartial = {
    ...publicPartial,
    ...(partial.notificationEmail !== undefined
      ? { notificationEmail: partial.notificationEmail.trim().slice(0, 254) }
      : {}),
  };

  await updateDoc(doc(db, 'microapps', appId), privatePartial);
  await updateDoc(doc(db, 'slugs', slug), {
    ...publicPartial,
    ownerPlan,
  });
}

export async function toggleMicroAppStatus(
  appId: string,
  slug: string,
  status: 'active' | 'paused',
): Promise<void> {
  await updateDoc(doc(db, 'microapps', appId), { status, updatedAt: serverTimestamp() });
  await updateDoc(doc(db, 'slugs', slug), { status, updatedAt: serverTimestamp() });
}

export async function deleteMicroApp(appId: string, slug: string): Promise<void> {
  await deleteDoc(doc(db, 'microapps', appId));
  await deleteDoc(doc(db, 'slugs', slug));
}
