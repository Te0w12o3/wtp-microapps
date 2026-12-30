import {
  addDoc,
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
import { normalizeTheme, type MicroAppTheme } from '../utils/themeColors';
import {
  DEFAULT_SERVICES,
  DEFAULT_WEEKLY_SCHEDULE,
  calculateDepositAmount,
  normalizeDateOverrides,
  normalizeDaySchedule,
  normalizeDepositConfig,
  normalizeWeeklySchedule,
  type AppointmentService,
  type DateScheduleOverrides,
  type DaySchedule,
  type DepositConfig,
  type WeeklySchedule,
} from './microapps';

export interface PublicMicroApp {
  slug: string;
  appId: string;
  ownerId: string;
  name: string;
  description: string;
  whatsapp: string;
  bufferMinutes: number;
  ownerPlan: PlanId;
  status: 'draft' | 'active' | 'paused';
  services: AppointmentService[];
  weeklySchedule: WeeklySchedule;
  blockedDates: string[];
  dateOverrides: DateScheduleOverrides;
  calendarConnected: boolean;
  depositConfig: DepositConfig;
  logoUrl: string;
  coverUrl: string;
  location: string;
  instagram: string;
  theme: MicroAppTheme;
}

export interface BookingRecord {
  id: string;
  appId: string;
  slug: string;
  ownerId: string;
  serviceId: string;
  serviceName: string;
  durationMin: number;
  price: number;
  date: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  notes: string;
  status: 'confirmed' | 'pending_deposit' | 'canceled';
  depositRequired?: boolean;
  depositAmount?: number;
  calendarEventId: string | null;
  createdAt?: Timestamp;
}

export interface TimeRange {
  startMin: number;
  endMin: number;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getLocalDayOfWeek(isoDate: string): keyof WeeklySchedule {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return String(dt.getDay()) as keyof WeeklySchedule;
}

/**
 * Resuelve la disponibilidad efectiva para una fecha puntual:
 * 1) Si hay excepción en dateOverrides[isoDate], manda esa configuración (puede cambiar franjas, abrir un día cerrado o cerrarlo).
 * 2) Si figura en blockedDates, queda cerrado.
 * 3) Si no, aplica la semana tipo habitual.
 */
export function resolveScheduleForDate(
  isoDate: string,
  weeklySchedule: WeeklySchedule,
  blockedDates: string[] = [],
  dateOverrides?: DateScheduleOverrides,
): { schedule: DaySchedule; source: 'override' | 'blocked' | 'weekly' } {
  const override = dateOverrides?.[isoDate];
  if (override) {
    return {
      schedule: {
        enabled: override.enabled,
        ranges: override.ranges.map((r) => ({ ...r })),
      },
      source: 'override',
    };
  }
  if (blockedDates.includes(isoDate)) {
    return {
      schedule: { enabled: false, ranges: [] },
      source: 'blocked',
    };
  }
  const dayKey = getLocalDayOfWeek(isoDate);
  const base = normalizeDaySchedule(weeklySchedule[dayKey], DEFAULT_WEEKLY_SCHEDULE[dayKey]);
  return { schedule: base, source: 'weekly' };
}

export async function getPublicMicroAppBySlug(slug: string): Promise<PublicMicroApp | null> {
  const snap = await getDoc(doc(db, 'slugs', slug));
  if (!snap.exists()) return null;
  const data = snap.data() as Partial<PublicMicroApp>;
  return {
    slug: snap.id,
    appId: data.appId ?? '',
    ownerId: data.ownerId ?? '',
    name: data.name ?? 'Negocio',
    description: data.description ?? '',
    whatsapp: data.whatsapp ?? '',
    bufferMinutes: data.bufferMinutes ?? 15,
    ownerPlan: data.ownerPlan ?? 'free',
    status: data.status ?? 'active',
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

function isoDateTimeToBuenosAiresMinutes(isoStr: string, targetDate: string): number {
  const dt = new Date(isoStr);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(dt);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const datePart = `${map.year}-${map.month}-${map.day}`;
  if (datePart < targetDate) return 0;
  if (datePart > targetDate) return 24 * 60;
  return Number(map.hour) * 60 + Number(map.minute);
}

export async function getOccupiedRanges(
  appId: string,
  date: string,
  checkCalendar: boolean,
): Promise<TimeRange[]> {
  const q = query(
    collection(db, 'occupiedSlots'),
    where('appId', '==', appId),
    where('date', '==', date),
  );
  const snap = await getDocs(q);
  const ranges: TimeRange[] = snap.docs.map((d) => {
    const data = d.data() as { startTime: string; endTime: string };
    return {
      startMin: timeToMinutes(data.startTime),
      endMin: timeToMinutes(data.endTime),
    };
  });

  if (checkCalendar) {
    try {
      const res = await fetch(
        `/api/calendar/availability?appId=${encodeURIComponent(appId)}&date=${encodeURIComponent(date)}`,
      );
      if (res.ok) {
        const json = (await res.json()) as {
          connected?: boolean;
          busy?: { start: string; end: string }[];
        };
        if (json.connected && Array.isArray(json.busy)) {
          for (const b of json.busy) {
            const startMin = isoDateTimeToBuenosAiresMinutes(b.start, date);
            const endMin = isoDateTimeToBuenosAiresMinutes(b.end, date);
            if (endMin > startMin) {
              ranges.push({ startMin, endMin });
            }
          }
        }
      }
    } catch {
      // Silencioso si no hay backend /api levantado en modo local básico
    }
  }

  return ranges;
}

function mergeIntervals(intervals: TimeRange[]): TimeRange[] {
  if (intervals.length <= 1) return intervals;
  const sorted = [...intervals].sort((a, b) => a.startMin - b.startMin);
  const merged: TimeRange[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.startMin <= prev.endMin) {
      prev.endMin = Math.max(prev.endMin, curr.endMin);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

function subtractBlockedIntervals(window: TimeRange, blocked: TimeRange[]): TimeRange[] {
  let freeSegments: TimeRange[] = [{ ...window }];
  for (const b of blocked) {
    const next: TimeRange[] = [];
    for (const seg of freeSegments) {
      if (b.endMin <= seg.startMin || b.startMin >= seg.endMin) {
        next.push(seg);
      } else {
        if (b.startMin > seg.startMin) {
          next.push({ startMin: seg.startMin, endMin: b.startMin });
        }
        if (b.endMin < seg.endMin) {
          next.push({ startMin: b.endMin, endMin: seg.endMin });
        }
      }
    }
    freeSegments = next;
  }
  return freeSegments;
}

export function hasRangeOverlap(
  startMin: number,
  durationMin: number,
  bufferMin: number,
  occupiedRanges: TimeRange[],
): boolean {
  const endMin = startMin + durationMin;
  return occupiedRanges.some(
    (r) => startMin < r.endMin + bufferMin && endMin + bufferMin > r.startMin,
  );
}

/**
 * Calcula los turnos disponibles descontando cualquier servicio ocupado (sin importar su duración)
 * más el tiempo de descanso, y encadena nuevos turnos exactamente desde el instante en que queda libre.
 */
export function generateAvailableSlots(
  daySchedule: DaySchedule,
  durationMin: number,
  bufferMin: number,
  occupiedRanges: TimeRange[],
  dateISO: string,
): string[] {
  const normalized = normalizeDaySchedule(daySchedule, DEFAULT_WEEKLY_SCHEDULE['1']);
  if (!normalized.enabled || normalized.ranges.length === 0) return [];

  const step = Math.max(5, durationMin + bufferMin);
  const now = new Date();
  const todayISO = formatDateISO(now);
  const currentMinNow = now.getHours() * 60 + now.getMinutes() + 30;

  // Cada turno ya reservado bloquea desde (inicio - descanso) hasta (fin + descanso)
  const paddedBlocked = mergeIntervals(
    occupiedRanges.map((r) => ({
      startMin: r.startMin - bufferMin,
      endMin: r.endMin + bufferMin,
    })),
  );

  const slotSet = new Set<number>();
  const sortedWorkingBlocks = [...normalized.ranges].sort(
    (a, b) => timeToMinutes(a.start) - timeToMinutes(b.start),
  );

  for (const block of sortedWorkingBlocks) {
    const openMin = timeToMinutes(block.start);
    const closeMin = timeToMinutes(block.end);
    if (closeMin <= openMin) continue;

    const freeSegments = subtractBlockedIntervals(
      { startMin: openMin, endMin: closeMin },
      paddedBlocked,
    );

    for (const seg of freeSegments) {
      for (let start = seg.startMin; start + durationMin <= seg.endMin; start += step) {
        if (dateISO === todayISO && start < currentMinNow) {
          continue;
        }
        if (!hasRangeOverlap(start, durationMin, bufferMin, occupiedRanges)) {
          slotSet.add(start);
        }
      }
    }
  }

  return Array.from(slotSet)
    .sort((a, b) => a - b)
    .map(minutesToTime);
}

export async function createPublicBooking(input: {
  app: PublicMicroApp;
  service: AppointmentService;
  date: string;
  startTime: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  notes: string;
}): Promise<BookingRecord> {
  const cleanName = input.clientName.trim().slice(0, 80);
  const cleanPhone = input.clientPhone.trim().slice(0, 30);
  const cleanEmail = input.clientEmail.trim().toLowerCase().slice(0, 254);
  const cleanNotes = input.notes.trim().slice(0, 300);

  if (cleanName.length < 2) {
    throw new Error('Ingresá tu nombre y apellido.');
  }
  if (cleanPhone.replace(/\D/g, '').length < 6) {
    throw new Error('Ingresá un número de WhatsApp válido.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Ingresá un email válido para recibir la confirmación.');
  }

  const startMin = timeToMinutes(input.startTime);
  const endTime = minutesToTime(startMin + input.service.durationMin);

  const freshOccupied = await getOccupiedRanges(
    input.app.appId,
    input.date,
    input.app.calendarConnected,
  );
  if (hasRangeOverlap(startMin, input.service.durationMin, input.app.bufferMinutes, freshOccupied)) {
    throw new Error('Ese horario se superpone con otro turno en curso. Elegí otro horario disponible.');
  }

  const slotId = `${input.app.appId}_${input.date}_${input.startTime.replace(':', '')}`;
  const slotRef = doc(db, 'occupiedSlots', slotId);

  const existingSlot = await getDoc(slotRef);
  if (existingSlot.exists()) {
    throw new Error('Ese horario acaba de ser reservado. Elegí otro disponible.');
  }

  try {
    await setDoc(slotRef, {
      appId: input.app.appId,
      ownerId: input.app.ownerId,
      date: input.date,
      startTime: input.startTime,
      endTime,
      durationMin: input.service.durationMin,
      status: 'booked',
      createdAt: serverTimestamp(),
    });
  } catch {
    throw new Error('Ese horario acaba de ser reservado. Elegí otro disponible.');
  }

  const depositAmount = calculateDepositAmount(input.service.price, input.app.depositConfig);
  const depositRequired = Boolean(input.app.depositConfig?.enabled && depositAmount > 0);
  const status: 'confirmed' | 'pending_deposit' = depositRequired ? 'pending_deposit' : 'confirmed';

  const bookingPayload = {
    appId: input.app.appId,
    slug: input.app.slug,
    ownerId: input.app.ownerId,
    serviceId: input.service.id,
    serviceName: input.service.name.slice(0, 100),
    durationMin: input.service.durationMin,
    price: input.service.price,
    date: input.date,
    startTime: input.startTime,
    endTime,
    clientName: cleanName,
    clientPhone: cleanPhone,
    clientEmail: cleanEmail,
    notes: cleanNotes,
    status,
    depositRequired,
    depositAmount,
    calendarEventId: null,
    createdAt: serverTimestamp(),
  };

  const bookingRef = await addDoc(collection(db, 'bookings'), bookingPayload);

  const sideEffects: Promise<unknown>[] = [
    fetch('/api/bookings/send-confirmation', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appId: input.app.appId, bookingId: bookingRef.id, kind: 'created' }),
    }).catch(() => {}),
  ];

  if (input.app.calendarConnected) {
    sideEffects.push(
      fetch('/api/calendar/create-event', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId: input.app.appId, bookingId: bookingRef.id }),
      }).catch(() => {}),
    );
  }

  await Promise.allSettled(sideEffects);

  const { createdAt: _ignored, ...restPayload } = bookingPayload;
  void _ignored;

  return {
    id: bookingRef.id,
    ...restPayload,
  };
}

export async function createOwnerBooking(input: {
  appId: string;
  slug: string;
  ownerId: string;
  calendarConnected: boolean;
  service: AppointmentService;
  date: string;
  startTime: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  notes?: string;
  depositRequired?: boolean;
  depositAmount?: number;
}): Promise<{ booking: BookingRecord; emailSent: boolean; whatsappSent: boolean }> {
  const cleanName = input.clientName.trim().slice(0, 80);
  const cleanPhone = input.clientPhone.trim().slice(0, 30);
  const cleanEmail = (input.clientEmail ?? '').trim().toLowerCase().slice(0, 254);
  const cleanNotes = (input.notes ?? '').trim().slice(0, 300);

  if (cleanName.length < 2) {
    throw new Error('Ingresá el nombre y apellido del cliente.');
  }
  if (cleanPhone.replace(/\D/g, '').length < 6) {
    throw new Error('Ingresá un número de WhatsApp válido.');
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('El formato del email no es válido.');
  }
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(input.date)) {
    throw new Error('Elegí una fecha válida.');
  }
  if (!/^[0-9]{2}:[0-9]{2}$/.test(input.startTime)) {
    throw new Error('Elegí un horario válido (HH:MM).');
  }

  const startMin = timeToMinutes(input.startTime);
  const endTime = minutesToTime(startMin + input.service.durationMin);
  const slotId = `${input.appId}_${input.date}_${input.startTime.replace(':', '')}`;
  const slotRef = doc(db, 'occupiedSlots', slotId);

  const existingSlot = await getDoc(slotRef);
  if (existingSlot.exists()) {
    await updateDoc(slotRef, {
      date: input.date,
      startTime: input.startTime,
      endTime,
      durationMin: input.service.durationMin,
      status: 'booked',
    });
  } else {
    await setDoc(slotRef, {
      appId: input.appId,
      ownerId: input.ownerId,
      date: input.date,
      startTime: input.startTime,
      endTime,
      durationMin: input.service.durationMin,
      status: 'booked',
      createdAt: serverTimestamp(),
    });
  }

  const depositRequired = Boolean(input.depositRequired && (input.depositAmount ?? 0) > 0);
  const depositAmount = depositRequired ? Math.round(input.depositAmount ?? 0) : 0;
  const status: 'confirmed' | 'pending_deposit' = depositRequired ? 'pending_deposit' : 'confirmed';

  const bookingPayload = {
    appId: input.appId,
    slug: input.slug,
    ownerId: input.ownerId,
    serviceId: input.service.id,
    serviceName: input.service.name.slice(0, 100),
    durationMin: input.service.durationMin,
    price: input.service.price,
    date: input.date,
    startTime: input.startTime,
    endTime,
    clientName: cleanName,
    clientPhone: cleanPhone,
    clientEmail: cleanEmail,
    notes: cleanNotes,
    status,
    depositRequired,
    depositAmount,
    calendarEventId: null,
    createdAt: serverTimestamp(),
  };

  const bookingRef = await addDoc(collection(db, 'bookings'), bookingPayload);

  let emailSent = false;
  let whatsappSent = false;

  const sideEffects: Promise<unknown>[] = [
    fetch('/api/bookings/send-confirmation', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appId: input.appId, bookingId: bookingRef.id, kind: 'created' }),
    })
      .then(async (r) => {
        if (r.ok) {
          const j = (await r.json()) as { clientSent?: boolean; whatsappSent?: boolean };
          emailSent = Boolean(j.clientSent);
          whatsappSent = Boolean(j.whatsappSent);
        }
      })
      .catch(() => {}),
  ];

  if (input.calendarConnected) {
    sideEffects.push(
      fetch('/api/calendar/create-event', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId: input.appId, bookingId: bookingRef.id }),
      }).catch(() => {}),
    );
  }

  await Promise.allSettled(sideEffects);

  const { createdAt: _ignored, ...restPayload } = bookingPayload;
  void _ignored;

  return {
    booking: { id: bookingRef.id, ...restPayload },
    emailSent,
    whatsappSent,
  };
}

export async function confirmBookingDeposit(booking: BookingRecord): Promise<void> {
  await updateDoc(doc(db, 'bookings', booking.id), { status: 'confirmed' });
  fetch('/api/bookings/send-confirmation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      appId: booking.appId,
      bookingId: booking.id,
      kind: 'deposit_confirmed',
    }),
  }).catch(() => {});
}

export async function rescheduleBooking(input: {
  booking: BookingRecord;
  newDate: string;
  newStartTime: string;
  reason?: string;
  idToken?: string;
  calendarConnected?: boolean;
}): Promise<{ updated: BookingRecord; emailSent: boolean }> {
  const { booking, newDate, newStartTime } = input;
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(newDate)) {
    throw new Error('Elegí una fecha válida.');
  }
  if (!/^[0-9]{2}:[0-9]{2}$/.test(newStartTime)) {
    throw new Error('Elegí un horario válido (HH:MM).');
  }
  if (newDate === booking.date && newStartTime === booking.startTime) {
    throw new Error('Elegí una fecha o un horario diferente al actual.');
  }

  const newEndTime = minutesToTime(timeToMinutes(newStartTime) + booking.durationMin);
  const oldSlotId = `${booking.appId}_${booking.date}_${booking.startTime.replace(':', '')}`;
  const newSlotId = `${booking.appId}_${newDate}_${newStartTime.replace(':', '')}`;

  const newSlotRef = doc(db, 'occupiedSlots', newSlotId);
  const existingNewSlot = await getDoc(newSlotRef);
  if (existingNewSlot.exists()) {
    await updateDoc(newSlotRef, {
      date: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      durationMin: booking.durationMin,
      status: 'booked',
    });
  } else {
    await setDoc(newSlotRef, {
      appId: booking.appId,
      ownerId: booking.ownerId,
      date: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      durationMin: booking.durationMin,
      status: 'booked',
      createdAt: serverTimestamp(),
    });
  }

  await updateDoc(doc(db, 'bookings', booking.id), {
    date: newDate,
    startTime: newStartTime,
    endTime: newEndTime,
  });

  if (oldSlotId !== newSlotId) {
    await deleteDoc(doc(db, 'occupiedSlots', oldSlotId)).catch(() => {});
  }

  let emailSent = false;
  if (input.idToken) {
    try {
      const emailRes = await fetch('/api/bookings/send-confirmation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${input.idToken}`,
        },
        body: JSON.stringify({
          appId: booking.appId,
          bookingId: booking.id,
          kind: 'rescheduled',
          previousDate: booking.date,
          previousStartTime: booking.startTime,
          reason: (input.reason ?? '').trim().slice(0, 240),
        }),
      });
      if (emailRes.ok) {
        const json = (await emailRes.json()) as { sent?: boolean };
        emailSent = Boolean(json.sent);
      }
    } catch {
      // Silencioso en modo local sin /api
    }

    if (input.calendarConnected && booking.calendarEventId) {
      fetch('/api/calendar/create-event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${input.idToken}`,
        },
        body: JSON.stringify({
          appId: booking.appId,
          bookingId: booking.id,
          mode: 'update',
        }),
      }).catch(() => {});
    }
  }

  return {
    updated: { ...booking, date: newDate, startTime: newStartTime, endTime: newEndTime },
    emailSent,
  };
}

export async function getOwnerBookings(ownerId: string, appId: string): Promise<BookingRecord[]> {
  const q = query(collection(db, 'bookings'), where('ownerId', '==', ownerId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<BookingRecord, 'id'>) }))
    .filter((b) => b.appId === appId)
    .sort((a, b) => {
      const cmpDate = a.date.localeCompare(b.date);
      if (cmpDate !== 0) return cmpDate;
      return a.startTime.localeCompare(b.startTime);
    });
}

export async function cancelBooking(booking: BookingRecord): Promise<void> {
  await updateDoc(doc(db, 'bookings', booking.id), { status: 'canceled' });
  const slotId = `${booking.appId}_${booking.date}_${booking.startTime.replace(':', '')}`;
  await deleteDoc(doc(db, 'occupiedSlots', slotId)).catch(() => {});
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleCalendarAddUrl(booking: BookingRecord, businessName: string): string {
  const compactDate = booking.date.replace(/-/g, '');
  const start = `${compactDate}T${booking.startTime.replace(':', '')}00`;
  const end = `${compactDate}T${booking.endTime.replace(':', '')}00`;
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', `${booking.serviceName} — ${businessName}`);
  url.searchParams.set('dates', `${start}/${end}`);
  url.searchParams.set('ctz', 'America/Argentina/Buenos_Aires');
  url.searchParams.set('details', `Reserva confirmada en ${businessName} vía WTP.`);
  return url.toString();
}
