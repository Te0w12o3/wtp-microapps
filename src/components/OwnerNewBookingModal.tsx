import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Loader2,
  MessageCircle,
  X,
} from 'lucide-react';
import { formatARS } from '../config/plans';
import {
  buildWhatsAppUrl,
  createOwnerBooking,
  formatDateISO,
  generateAvailableSlots,
  getOccupiedRanges,
  hasRangeOverlap,
  minutesToTime,
  resolveScheduleForDate,
  timeToMinutes,
  type BookingRecord,
  type TimeRange,
} from '../services/appointments';
import {
  calculateDepositAmount,
  type AppointmentService,
  type DateScheduleOverrides,
  type DepositConfig,
  type WeeklySchedule,
} from '../services/microapps';
import { MonthCalendarGrid } from './MonthCalendarGrid';

export interface OwnerBookingPrefill {
  date?: string;
  serviceId?: string;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  notes?: string;
  fromBooking?: BookingRecord;
}

interface OwnerNewBookingModalProps {
  appId: string;
  appName: string;
  slug: string;
  ownerId: string;
  services: AppointmentService[];
  weeklySchedule: WeeklySchedule;
  blockedDates: string[];
  dateOverrides: DateScheduleOverrides;
  bufferMinutes: number;
  depositConfig: DepositConfig;
  calendarConnected: boolean;
  existingBookings: BookingRecord[];
  todayISO: string;
  prefill?: OwnerBookingPrefill;
  onClose: () => void;
  onCreated: (booking: BookingRecord) => void;
}

function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return formatDateISO(dt);
}

function addMonthsISO(baseISO: string, months: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setMonth(dt.getMonth() + months);
  return formatDateISO(dt);
}

export function OwnerNewBookingModal({
  appId,
  appName,
  slug,
  ownerId,
  services,
  weeklySchedule,
  blockedDates,
  dateOverrides,
  bufferMinutes,
  depositConfig,
  calendarConnected,
  existingBookings,
  todayISO,
  prefill,
  onClose,
  onCreated,
}: OwnerNewBookingModalProps) {
  const initialDate =
    prefill?.date ||
    (prefill?.fromBooking ? addDaysISO(prefill.fromBooking.date, 7) : todayISO);
  const [initY, initM] = initialDate.split('-').map(Number);

  const [calYear, setCalYear] = useState(initY || new Date().getFullYear());
  const [calMonth, setCalMonth] = useState((initM || new Date().getMonth() + 1) - 1);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [serviceId, setServiceId] = useState(
    prefill?.serviceId || prefill?.fromBooking?.serviceId || services[0]?.id || '',
  );
  const [startTime, setStartTime] = useState('09:00');
  const [clientName, setClientName] = useState(
    prefill?.clientName || prefill?.fromBooking?.clientName || '',
  );
  const [clientPhone, setClientPhone] = useState(
    prefill?.clientPhone || prefill?.fromBooking?.clientPhone || '',
  );
  const [clientEmail, setClientEmail] = useState(
    prefill?.clientEmail || prefill?.fromBooking?.clientEmail || '',
  );
  const [notes, setNotes] = useState(prefill?.notes || '');
  const [requestDeposit, setRequestDeposit] = useState(false);

  const [loadingSlots, setLoadingSlots] = useState(false);
  const [occupiedRanges, setOccupiedRanges] = useState<TimeRange[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    booking: BookingRecord;
    emailSent: boolean;
    whatsappSent: boolean;
  } | null>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) ?? services[0],
    [services, serviceId],
  );

  const bookingsCountByDate = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of existingBookings) {
      if (b.status !== 'canceled') {
        map[b.date] = (map[b.date] || 0) + 1;
      }
    }
    return map;
  }, [existingBookings]);

  const jumpToDate = (iso: string) => {
    const [y, m] = iso.split('-').map(Number);
    setSelectedDate(iso);
    if (y && m) {
      setCalYear(y);
      setCalMonth(m - 1);
    }
  };

  useEffect(() => {
    if (!selectedDate || !selectedService) return;
    let canceled = false;
    setLoadingSlots(true);

    getOccupiedRanges(appId, selectedDate, calendarConnected)
      .then((ranges) => {
        if (canceled) return;
        setOccupiedRanges(ranges);
        const resolved = resolveScheduleForDate(
          selectedDate,
          weeklySchedule,
          blockedDates,
          dateOverrides,
        );
        if (resolved.schedule.enabled) {
          const slots = generateAvailableSlots(
            resolved.schedule,
            selectedService.durationMin,
            bufferMinutes,
            ranges,
            selectedDate,
          );
          setAvailableSlots(slots);
          if (slots.length > 0) {
            setStartTime(slots[0]);
          }
        } else {
          setAvailableSlots([]);
        }
      })
      .finally(() => {
        if (!canceled) setLoadingSlots(false);
      });

    return () => {
      canceled = true;
    };
  }, [
    appId,
    selectedDate,
    selectedService,
    weeklySchedule,
    blockedDates,
    dateOverrides,
    bufferMinutes,
    calendarConnected,
  ]);

  const validTime = /^[0-9]{2}:[0-9]{2}$/.test(startTime);
  const endLabel =
    validTime && selectedService
      ? minutesToTime(timeToMinutes(startTime) + selectedService.durationMin)
      : '';
  const hasOverlap =
    validTime &&
    selectedService &&
    hasRangeOverlap(timeToMinutes(startTime), selectedService.durationMin, bufferMinutes, occupiedRanges);
  const computedDeposit = selectedService
    ? calculateDepositAmount(selectedService.price, depositConfig)
    : 0;

  const baseForJumps = prefill?.fromBooking?.date || todayISO;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;
    setErrorMsg(null);
    setSaving(true);
    try {
      const res = await createOwnerBooking({
        appId,
        slug,
        ownerId,
        calendarConnected,
        service: selectedService,
        date: selectedDate,
        startTime,
        clientName,
        clientPhone,
        clientEmail,
        notes,
        depositRequired: requestDeposit && computedDeposit > 0,
        depositAmount: requestDeposit ? computedDeposit : 0,
      });
      onCreated(res.booking);
      setCreatedResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No pudimos agendar el turno.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0F172A]">
                {prefill?.fromBooking
                  ? `Agendar próxima sesión para ${prefill.fromBooking.clientName}`
                  : 'Agendar nuevo turno'}
              </h3>
              <p className="text-xs text-slate-500">
                Elegí cualquier fecha futura (sin límite de días), confirmá y enviá el aviso por mail y WhatsApp.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdResult ? (
          <div className="space-y-5 py-2">
            <div className="p-5 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#10B981] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-base font-bold text-[#065F46]">¡Turno agendado con éxito!</h4>
                <p className="text-xs text-[#065F46]/90">
                  <strong>{createdResult.booking.clientName}</strong> · {createdResult.booking.serviceName} el{' '}
                  <strong className="font-mono">{createdResult.booking.date}</strong> de{' '}
                  <strong className="font-mono">
                    {createdResult.booking.startTime} a {createdResult.booking.endTime} hs
                  </strong>
                  .
                </p>
                <div className="flex flex-wrap gap-2 pt-2 text-[11px] font-semibold">
                  {calendarConnected && (
                    <span className="px-2.5 py-0.5 rounded-full bg-white text-[#065F46] border border-[#A7F3D0]">
                      ✓ Sincronizado en Google Calendar
                    </span>
                  )}
                  {createdResult.emailSent && (
                    <span className="px-2.5 py-0.5 rounded-full bg-white text-[#065F46] border border-[#A7F3D0]">
                      ✓ Confirmación enviada por mail
                    </span>
                  )}
                  {createdResult.whatsappSent && (
                    <span className="px-2.5 py-0.5 rounded-full bg-white text-[#065F46] border border-[#A7F3D0]">
                      ✓ WhatsApp automático enviado
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <a
                href={buildWhatsAppUrl(
                  createdResult.booking.clientPhone,
                  `Hola ${createdResult.booking.clientName}! Te confirmamos tu turno en ${appName} de ${createdResult.booking.serviceName} para el ${createdResult.booking.date} a las ${createdResult.booking.startTime} hs.${createdResult.booking.depositRequired ? ` Recordá enviar el comprobante de la seña (${formatARS(createdResult.booking.depositAmount ?? 0)} ARS).` : ''} ¡Te esperamos!`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3 px-4 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar confirmación por WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setCreatedResult(null);
                  jumpToDate(addDaysISO(createdResult.booking.date, 7));
                }}
                className="py-3 px-4 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-bold text-[#0F172A] cursor-pointer"
              >
                Agendar otra sesión
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Long-range monthly calendar + quick period jumps */}
            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase text-slate-500">Atajos rápidos de fecha</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '+1 semana', iso: addDaysISO(baseForJumps, 7) },
                    { label: '+15 días', iso: addDaysISO(baseForJumps, 15) },
                    { label: '+1 mes', iso: addMonthsISO(baseForJumps, 1) },
                    { label: '+2 meses', iso: addMonthsISO(baseForJumps, 2) },
                  ].map((jump) => (
                    <button
                      key={jump.label}
                      type="button"
                      onClick={() => jumpToDate(jump.iso)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        selectedDate === jump.iso
                          ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-slate-700 hover:border-blue-300'
                      }`}
                    >
                      {jump.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]">
                <MonthCalendarGrid
                  year={calYear}
                  month={calMonth}
                  selectedDate={selectedDate}
                  todayISO={todayISO}
                  disablePast
                  onPrevMonth={() => {
                    if (calMonth === 0) {
                      setCalYear((y) => y - 1);
                      setCalMonth(11);
                    } else {
                      setCalMonth((m) => m - 1);
                    }
                  }}
                  onNextMonth={() => {
                    if (calMonth === 11) {
                      setCalYear((y) => y + 1);
                      setCalMonth(0);
                    } else {
                      setCalMonth((m) => m + 1);
                    }
                  }}
                  onGoToday={() => jumpToDate(todayISO)}
                  onSelectDate={setSelectedDate}
                  getDayTone={(iso) => {
                    const res = resolveScheduleForDate(iso, weeklySchedule, blockedDates, dateOverrides);
                    if (!res.schedule.enabled) return 'closed';
                    if ((bookingsCountByDate[iso] || 0) > 0) return 'busy';
                    if (res.source === 'override') return 'override';
                    return 'default';
                  }}
                  renderDayMeta={(iso) => {
                    const count = bookingsCountByDate[iso] || 0;
                    const selected = iso === selectedDate;
                    if (count > 0) {
                      return (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                            selected ? 'bg-white/20 text-white' : 'bg-[#10B981]/15 text-[#065F46]'
                          }`}
                        >
                          {count}t
                        </span>
                      );
                    }
                    return null;
                  }}
                />
              </div>
            </div>

            {/* RIGHT: Service, Time, Client Details */}
            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">Servicio</label>
                  <select
                    value={serviceId}
                    onChange={(e) => setServiceId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-sm"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.durationMin} min · {formatARS(s.price)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                    Horario ({selectedDate})
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm font-mono"
                    required
                  />
                  {endLabel && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Finaliza <strong className="font-mono">{endLabel} hs</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Suggested free slots */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Horarios disponibles ese día</span>
                  {loadingSlots && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />}
                </div>
                {availableSlots.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setStartTime(slot)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                          startTime === slot
                            ? 'bg-[#2563EB] border-[#2563EB] text-white'
                            : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#2563EB]'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                ) : (
                  !loadingSlots && (
                    <p className="text-[11px] text-slate-500">
                      Sin horarios estándar libres ese día; igual podés escribir cualquier hora manual arriba.
                    </p>
                  )
                )}
              </div>

              {hasOverlap && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>Ese horario coincide con otro turno existente. Como profesional igual podés agendarlo.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">Cliente</label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Nombre y apellido"
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+54 9 11 1234-5678"
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                    Email (para mandar confirmación)
                  </label>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="cliente@gmail.com (opcional)"
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">Nota (opcional)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Seguimiento cervical"
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
              </div>

              {depositConfig.enabled && computedDeposit > 0 && (
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requestDeposit}
                    onChange={(e) => setRequestDeposit(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-600 cursor-pointer"
                  />
                  <span>
                    Marcar como <strong>Pendiente de seña ({formatARS(computedDeposit)} ARS)</strong> (si lo dejás
                    destildado, queda confirmado directo).
                  </span>
                </label>
              )}

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirmar y agendar turno</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
