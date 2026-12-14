import { Copy, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import {
  DAY_LABELS,
  type TimeBlock,
  type WeeklySchedule,
} from '../services/microapps';
import { minutesToTime, timeToMinutes } from '../services/appointments';
import { BufferTimeControl } from './BufferTimeControl';

interface ScheduleEditorProps {
  weeklySchedule: WeeklySchedule;
  blockedDates: string[];
  newBlockedDate: string;
  todayISO: string;
  bufferMinutes: number;
  sampleDurationMin?: number;
  sampleServiceName?: string;
  saving: boolean;
  onChangeSchedule: (next: WeeklySchedule) => void;
  onChangeBufferMinutes: (mins: number) => void;
  onChangeNewBlockedDate: (v: string) => void;
  onAddBlockedDate: () => void;
  onRemoveBlockedDate: (d: string) => void;
  onSave: () => void;
}

const MAX_RANGES_PER_DAY = 6;

const QUICK_PRESETS: { label: string; ranges: TimeBlock[] }[] = [
  {
    label: 'Cortado (09-13 y 15-19)',
    ranges: [
      { start: '09:00', end: '13:00' },
      { start: '15:00', end: '19:00' },
    ],
  },
  {
    label: 'Corrido (09-18)',
    ranges: [{ start: '09:00', end: '18:00' }],
  },
  {
    label: 'Solo tarde (14-20)',
    ranges: [{ start: '14:00', end: '20:00' }],
  },
];

function suggestNextRange(existing: TimeBlock[]): TimeBlock {
  if (existing.length === 0) return { start: '09:00', end: '13:00' };
  const lastEnd = timeToMinutes(existing[existing.length - 1].end);
  if (lastEnd <= 13 * 60 + 30) {
    return { start: '15:00', end: '19:00' };
  }
  const nextStart = Math.min(22 * 60, lastEnd + 60);
  const nextEnd = Math.min(23 * 60 + 30, nextStart + 180);
  return {
    start: minutesToTime(nextStart),
    end: minutesToTime(nextEnd > nextStart ? nextEnd : Math.min(23 * 60 + 45, nextStart + 60)),
  };
}

export function ScheduleEditor({
  weeklySchedule,
  blockedDates,
  newBlockedDate,
  todayISO,
  bufferMinutes,
  sampleDurationMin,
  sampleServiceName,
  saving,
  onChangeSchedule,
  onChangeBufferMinutes,
  onChangeNewBlockedDate,
  onAddBlockedDate,
  onRemoveBlockedDate,
  onSave,
}: ScheduleEditorProps) {
  const applyPresetToWeekdays = (ranges: TimeBlock[]) => {
    const next: WeeklySchedule = { ...weeklySchedule };
    (['1', '2', '3', '4', '5'] as const).forEach((k) => {
      next[k] = { enabled: true, ranges: ranges.map((r) => ({ ...r })) };
    });
    onChangeSchedule(next);
  };

  const toggleDay = (dayKey: keyof WeeklySchedule, enabled: boolean) => {
    const current = weeklySchedule[dayKey];
    onChangeSchedule({
      ...weeklySchedule,
      [dayKey]: {
        enabled,
        ranges:
          current.ranges.length > 0 ? current.ranges : [{ start: '09:00', end: '13:00' }],
      },
    });
  };

  const updateRange = (
    dayKey: keyof WeeklySchedule,
    idx: number,
    field: 'start' | 'end',
    value: string,
  ) => {
    const current = weeklySchedule[dayKey];
    const nextRanges = current.ranges.map((r, i) => (i === idx ? { ...r, [field]: value } : r));
    onChangeSchedule({
      ...weeklySchedule,
      [dayKey]: { ...current, ranges: nextRanges },
    });
  };

  const addRange = (dayKey: keyof WeeklySchedule) => {
    const current = weeklySchedule[dayKey];
    if (current.ranges.length >= MAX_RANGES_PER_DAY) return;
    onChangeSchedule({
      ...weeklySchedule,
      [dayKey]: {
        ...current,
        ranges: [...current.ranges, suggestNextRange(current.ranges)],
      },
    });
  };

  const removeRange = (dayKey: keyof WeeklySchedule, idx: number) => {
    const current = weeklySchedule[dayKey];
    if (current.ranges.length <= 1) return;
    onChangeSchedule({
      ...weeklySchedule,
      [dayKey]: {
        ...current,
        ranges: current.ranges.filter((_, i) => i !== idx),
      },
    });
  };

  const copyDayToActiveDays = (sourceKey: keyof WeeklySchedule) => {
    const sourceRanges = weeklySchedule[sourceKey].ranges;
    const next: WeeklySchedule = { ...weeklySchedule };
    (Object.keys(next) as (keyof WeeklySchedule)[]).forEach((k) => {
      if (k !== sourceKey && next[k].enabled) {
        next[k] = {
          ...next[k],
          ranges: sourceRanges.map((r) => ({ ...r })),
        };
      }
    });
    onChangeSchedule(next);
  };

  const hasInvalidRanges = DAY_LABELS.some(({ key }) => {
    const day = weeklySchedule[key];
    if (!day.enabled) return false;
    return day.ranges.some((r) => timeToMinutes(r.end) <= timeToMinutes(r.start));
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">Horarios de atención</h1>
        <p className="text-sm text-slate-600 mt-1">
          Tachá los días que no trabajás y agregá 2 o más franjas por día (por ejemplo mañana y tarde, dejando libre el
          almuerzo).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Disponibilidad semanal</h2>
              <p className="text-xs text-slate-500">Podés combinar múltiples bloques horarios por cada día.</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPresetToWeekdays(preset.ranges)}
                  className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-blue-50 hover:text-[#2563EB] border border-[#E2E8F0] text-[11px] font-semibold text-slate-600 transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {DAY_LABELS.map((day) => {
              const d = weeklySchedule[day.key];
              return (
                <div
                  key={day.key}
                  className={`p-4 rounded-xl border transition-colors ${
                    d.enabled
                      ? 'bg-[#F8FAFC] border-[#E2E8F0]'
                      : 'bg-slate-50/60 border-slate-200/70 opacity-75'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    {/* Day toggle */}
                    <label className="flex items-center gap-3 cursor-pointer min-w-[130px] pt-1">
                      <input
                        type="checkbox"
                        checked={d.enabled}
                        onChange={(e) => toggleDay(day.key, e.target.checked)}
                        className="w-4 h-4 rounded text-[#2563EB] cursor-pointer"
                      />
                      <span
                        className={`text-sm font-semibold ${
                          d.enabled ? 'text-[#0F172A]' : 'text-slate-400 line-through'
                        }`}
                      >
                        {day.label}
                      </span>
                    </label>

                    {/* Time ranges list */}
                    {d.enabled ? (
                      <div className="flex-1 space-y-2.5">
                        {d.ranges.map((range, idx) => {
                          const invalid = timeToMinutes(range.end) <= timeToMinutes(range.start);
                          return (
                            <div key={idx} className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-semibold text-slate-400 w-16">
                                  Franja {idx + 1}
                                </span>
                                <input
                                  type="time"
                                  value={range.start}
                                  onChange={(e) => updateRange(day.key, idx, 'start', e.target.value)}
                                  className={`h-9 px-2.5 rounded-lg border bg-white text-xs font-mono ${
                                    invalid ? 'border-rose-400' : 'border-[#E2E8F0]'
                                  }`}
                                />
                                <span className="text-xs text-slate-500">a</span>
                                <input
                                  type="time"
                                  value={range.end}
                                  onChange={(e) => updateRange(day.key, idx, 'end', e.target.value)}
                                  className={`h-9 px-2.5 rounded-lg border bg-white text-xs font-mono ${
                                    invalid ? 'border-rose-400' : 'border-[#E2E8F0]'
                                  }`}
                                />
                                {d.ranges.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeRange(day.key, idx)}
                                    className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-slate-400 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                                    title="Quitar franja"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              {invalid && (
                                <p className="text-[11px] text-rose-600 font-medium pl-18">
                                  La hora de cierre debe ser posterior al inicio.
                                </p>
                              )}
                            </div>
                          );
                        })}

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          {d.ranges.length < MAX_RANGES_PER_DAY && (
                            <button
                              type="button"
                              onClick={() => addRange(day.key)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Agregar otra franja</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => copyDayToActiveDays(day.key)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
                            title="Copiar estas franjas a todos los días activos"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Copiar a días activos</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-slate-400 italic self-center sm:pt-1">
                        Cerrado / Día tachado
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {hasInvalidRanges && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              Corregí las franjas marcadas en rojo (la hora de fin debe ser mayor a la hora de inicio) antes de guardar.
            </div>
          )}

          <button
            type="button"
            disabled={saving || hasInvalidRanges}
            onClick={onSave}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Guardar horarios</span>
          </button>
        </div>

        {/* Right Column: Buffer Time + Blocked Dates */}
        <div className="lg:col-span-4 space-y-5">
          <BufferTimeControl
            bufferMinutes={bufferMinutes}
            sampleDurationMin={sampleDurationMin}
            sampleServiceName={sampleServiceName}
            saving={saving}
            onChangeBufferMinutes={onChangeBufferMinutes}
            onSave={onSave}
          />

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-xs">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Fechas bloqueadas</h2>
              <p className="text-xs text-slate-500 mt-1">
                Tachá días puntuales del calendario (feriados, viajes o descanso).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                min={todayISO}
                value={newBlockedDate}
                onChange={(e) => onChangeNewBlockedDate(e.target.value)}
                className="flex-1 h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm"
              />
              <button
                type="button"
                onClick={onAddBlockedDate}
                className="px-4 h-10 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                Bloquear
              </button>
            </div>

            {blockedDates.length === 0 ? (
              <p className="text-xs text-slate-400">No tenés fechas bloqueadas.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {blockedDates.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-[#E2E8F0] text-xs font-mono text-slate-700"
                  >
                    <span>{d}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveBlockedDate(d)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
