import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, CalendarClock, Loader2, Mail, X } from 'lucide-react';
import {
  generateAvailableSlots,
  getOccupiedRanges,
  hasRangeOverlap,
  minutesToTime,
  resolveScheduleForDate,
  timeToMinutes,
  type BookingRecord,
  type TimeRange,
} from '../services/appointments';
import type { DateScheduleOverrides, WeeklySchedule } from '../services/microapps';

interface RescheduleBookingModalProps {
  booking: BookingRecord;
  weeklySchedule: WeeklySchedule;
  blockedDates: string[];
  dateOverrides: DateScheduleOverrides;
  bufferMinutes: number;
  calendarConnected: boolean;
  saving: boolean;
  onClose: () => void;
  onConfirm: (payload: { newDate: string; newStartTime: string; reason: string }) => Promise<void>;
}

export function RescheduleBookingModal({
  booking,
  weeklySchedule,
  blockedDates,
  dateOverrides,
  bufferMinutes,
  calendarConnected,
  saving,
  onClose,
  onConfirm,
}: RescheduleBookingModalProps) {
  const [newDate, setNewDate] = useState(booking.date);
  const [newStartTime, setNewStartTime] = useState(booking.startTime);
  const [reason, setReason] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [occupiedOther, setOccupiedOther] = useState<TimeRange[]>([]);
  const [suggestedSlots, setSuggestedSlots] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!newDate) return;
    let canceled = false;
    setLoadingSlots(true);

    getOccupiedRanges(booking.appId, newDate, calendarConnected)
      .then((ranges) => {
        if (canceled) return;
        const ownStart = timeToMinutes(booking.startTime);
        const ownEnd = timeToMinutes(booking.endTime);
        // Excluimos el propio rango actual del turno si estamos mirando la misma fecha
        const filtered =
          newDate === booking.date
            ? ranges.filter((r) => !(r.startMin === ownStart && r.endMin === ownEnd))
            : ranges;
        setOccupiedOther(filtered);

        const resolved = resolveScheduleForDate(
          newDate,
          weeklySchedule,
          blockedDates,
          dateOverrides,
        );
        if (resolved.schedule.enabled) {
          const slots = generateAvailableSlots(
            resolved.schedule,
            booking.durationMin,
            bufferMinutes,
            filtered,
            newDate,
          );
          setSuggestedSlots(slots);
        } else {
          setSuggestedSlots([]);
        }
      })
      .finally(() => {
        if (!canceled) setLoadingSlots(false);
      });

    return () => {
      canceled = true;
    };
  }, [booking, newDate, weeklySchedule, blockedDates, dateOverrides, bufferMinutes, calendarConnected]);

  const validTime = /^[0-9]{2}:[0-9]{2}$/.test(newStartTime);
  const newEndLabel = validTime
    ? minutesToTime(timeToMinutes(newStartTime) + booking.durationMin)
    : '';
  const hasOverlapWarning =
    validTime &&
    hasRangeOverlap(timeToMinutes(newStartTime), booking.durationMin, bufferMinutes, occupiedOther);
  const unchanged = newDate === booking.date && newStartTime === booking.startTime;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (unchanged) {
      setErrorMsg('Elegí una fecha o un horario diferente al actual.');
      return;
    }
    try {
      await onConfirm({ newDate, newStartTime, reason });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No pudimos reprogramar el turno.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl w-full max-w-lg p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Reprogramar turno</h3>
              <p className="text-xs text-slate-500">
                {booking.clientName} · {booking.serviceName} ({booking.durationMin} min)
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

        <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs flex items-center justify-between gap-2">
          <span className="text-slate-500">Horario actual</span>
          <span className="font-mono font-bold text-[#0F172A]">
            {booking.date} · {booking.startTime} a {booking.endTime} hs
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                Nueva fecha
              </label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                Nuevo horario (libre)
              </label>
              <input
                type="time"
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm font-mono"
                required
              />
              {newEndLabel && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Finaliza a las <strong className="font-mono">{newEndLabel} hs</strong>
                </p>
              )}
            </div>
          </div>

          {/* Suggested free slots for quick 1-click selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Horarios libres sugeridos para ese día
              </span>
              {loadingSlots && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />}
            </div>
            {suggestedSlots.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                {suggestedSlots.map((slot) => {
                  const selected = newStartTime === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setNewStartTime(slot)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#2563EB]'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            ) : (
              !loadingSlots && (
                <p className="text-[11px] text-slate-500">
                  No hay franjas libres estándar ese día, pero igual podés escribir cualquier horario manual arriba.
                </p>
              )
            )}
          </div>

          {hasOverlapWarning && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Aviso: ese horario coincide o queda sin descanso respecto a otro turno existente. Como
                administrador igual podés moverlo si lo necesitás.
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
              Motivo / mensaje para el cliente (opcional)
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Reorganizamos la agenda del día. ¡Cualquier duda escribinos por WhatsApp!"
              className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm resize-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex items-start gap-2 text-xs text-slate-700">
            <Mail className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
            <span>
              {booking.clientEmail ? (
                <>
                  Al guardar, se enviará un email automático a <strong>{booking.clientEmail}</strong> con el nuevo horario.
                </>
              ) : (
                <>Este turno anterior no tiene email registrado; podés avisarle al cliente por WhatsApp.</>
              )}
            </span>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || unchanged}
              className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Guardar y avisar al cliente</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
