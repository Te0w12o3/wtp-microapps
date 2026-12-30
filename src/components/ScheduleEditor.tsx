import { useState } from 'react';
import { CalendarDays, CalendarRange, Copy, Loader2, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import {
  DAY_LABELS,
  type DateScheduleOverrides,
  type DaySchedule,
  type TimeBlock,
  type WeeklySchedule,
} from '../services/microapps';
import {
  minutesToTime,
  resolveScheduleForDate,
  timeToMinutes,
} from '../services/appointments';
import { BufferTimeControl } from './BufferTimeControl';
import { MonthCalendarGrid } from './MonthCalendarGrid';

interface ScheduleEditorProps {
  weeklySchedule: WeeklySchedule;
  blockedDates: string[];
  dateOverrides: DateScheduleOverrides;
  newBlockedDate: string;
  todayISO: string;
  bufferMinutes: number;
  sampleDurationMin?: number;
  sampleServiceName?: string;
  saving: boolean;
  onChangeSchedule: (next: WeeklySchedule) => void;
  onChangeDateOverrides: (next: DateScheduleOverrides) => void;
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

function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function ScheduleEditor({
  weeklySchedule,
  blockedDates,
  dateOverrides,
  newBlockedDate,
  todayISO,
  bufferMinutes,
  sampleDurationMin,
  sampleServiceName,
  saving,
  onChangeSchedule,
  onChangeDateOverrides,
  onChangeBufferMinutes,
  onChangeNewBlockedDate,
  onAddBlockedDate,
  onRemoveBlockedDate,
  onSave,
}: ScheduleEditorProps) {
  const now = new Date();
  const [viewMode, setViewMode] = useState<'weekly' | 'monthly'>('weekly');
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO);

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

  // Monthly day-by-day override helpers
  const resolvedSelected = resolveScheduleForDate(
    selectedDate,
    weeklySchedule,
    blockedDates,
    dateOverrides,
  );
  const selectedDaySchedule: DaySchedule = resolvedSelected.schedule;
  const hasExplicitOverride = Boolean(dateOverrides[selectedDate]);

  const setSelectedDayOverride = (nextDay: DaySchedule) => {
    onChangeDateOverrides({
      ...dateOverrides,
      [selectedDate]: nextDay,
    });
  };

  const resetSelectedDayToWeekly = () => {
    const next = { ...dateOverrides };
    delete next[selectedDate];
    onChangeDateOverrides(next);
    if (blockedDates.includes(selectedDate)) {
      onRemoveBlockedDate(selectedDate);
    }
  };

  const toggleSelectedDateEnabled = (enabled: boolean) => {
    const baseRanges =
      selectedDaySchedule.ranges.length > 0
        ? selectedDaySchedule.ranges
        : [{ start: '09:00', end: '13:00' }];
    setSelectedDayOverride({
      enabled,
      ranges: enabled ? baseRanges : [],
    });
  };

  const updateSelectedDateRange = (idx: number, field: 'start' | 'end', value: string) => {
    const baseRanges =
      selectedDaySchedule.ranges.length > 0
        ? selectedDaySchedule.ranges
        : [{ start: '09:00', end: '13:00' }];
    setSelectedDayOverride({
      enabled: true,
      ranges: baseRanges.map((r, i) => (i === idx ? { ...r, [field]: value } : r)),
    });
  };

  const addSelectedDateRange = () => {
    if (selectedDaySchedule.ranges.length >= MAX_RANGES_PER_DAY) return;
    setSelectedDayOverride({
      enabled: true,
      ranges: [...selectedDaySchedule.ranges, suggestNextRange(selectedDaySchedule.ranges)],
    });
  };

  const removeSelectedDateRange = (idx: number) => {
    if (selectedDaySchedule.ranges.length <= 1) return;
    setSelectedDayOverride({
      enabled: true,
      ranges: selectedDaySchedule.ranges.filter((_, i) => i !== idx),
    });
  };

  const hasInvalidWeekly = DAY_LABELS.some(({ key }) => {
    const day = weeklySchedule[key];
    if (!day.enabled) return false;
    return day.ranges.some((r) => timeToMinutes(r.end) <= timeToMinutes(r.start));
  });

  const hasInvalidOverrides = Object.values(dateOverrides).some(
    (d) => d.enabled && d.ranges.some((r) => timeToMinutes(r.end) <= timeToMinutes(r.start)),
  );

  const hasInvalidRanges = hasInvalidWeekly || hasInvalidOverrides;
  const overrideCount = Object.keys(dateOverrides).length;

  const prevMonth = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
    setSelectedDate(todayISO);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">Horarios de atención</h1>
          <p className="text-sm text-slate-600 mt-1">
            Configurá tu semana habitual o cambiá a la vista mensual para ajustar días puntuales uno por uno.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="inline-flex items-center p-1 rounded-xl bg-white border border-[#E2E8F0] self-start shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'weekly'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Semana tipo</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'monthly'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Vista mensual</span>
            {overrideCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  viewMode === 'monthly' ? 'bg-white/20 text-white' : 'bg-blue-50 text-[#2563EB]'
                }`}
              >
                {overrideCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {viewMode === 'weekly' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Disponibilidad semanal</h2>
                <p className="text-xs text-slate-500">Podés combinar múltiples franjas horarias por cada día.</p>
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
                <h2 className="text-base font-bold text-[#0F172A]">Fechas bloqueadas rápidas</h2>
                <p className="text-xs text-slate-500 mt-1">
                  También podés abrir, cerrar o cambiar horarios día por día desde la <strong>Vista mensual</strong>.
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
      ) : (
        /* MONTHLY DAY-BY-DAY VIEW */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Calendario mensual de horarios</h2>
                <p className="text-xs text-slate-500">
                  Tocá cualquier día para modificar sus franjas, abrir un día libre o cerrarlo.
                </p>
              </div>
            </div>

            <MonthCalendarGrid
              year={calYear}
              month={calMonth}
              selectedDate={selectedDate}
              todayISO={todayISO}
              onPrevMonth={prevMonth}
              onNextMonth={nextMonth}
              onGoToday={goToday}
              onSelectDate={setSelectedDate}
              getDayTone={(iso) => {
                const res = resolveScheduleForDate(iso, weeklySchedule, blockedDates, dateOverrides);
                if (!res.schedule.enabled) return 'closed';
                if (res.source === 'override') return 'override';
                return 'default';
              }}
              renderDayMeta={(iso) => {
                const res = resolveScheduleForDate(iso, weeklySchedule, blockedDates, dateOverrides);
                const selected = iso === selectedDate;
                if (!res.schedule.enabled) {
                  return (
                    <span
                      className={`text-[9px] font-semibold truncate ${
                        selected ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      Cerrado
                    </span>
                  );
                }
                const first = res.schedule.ranges[0];
                return (
                  <span
                    className={`text-[9px] font-mono font-semibold truncate ${
                      selected
                        ? 'text-white'
                        : res.source === 'override'
                          ? 'text-[#2563EB]'
                          : 'text-slate-500'
                    }`}
                  >
                    {res.source === 'override' ? '★ ' : ''}
                    {first ? first.start : ''}
                  </span>
                );
              }}
            />

            <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-white border border-[#E2E8F0]" />
                Horario semanal habitual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-50 border border-blue-300" />
                ★ Horario personalizado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300" />
                Día cerrado
              </span>
            </div>
          </div>

          {/* Right Day Editor Panel */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  Editando día puntual
                </span>
                <h3 className="text-lg font-bold text-[#0F172A] capitalize mt-0.5">
                  {formatReadableDate(selectedDate)}
                </h3>
                <p className="text-xs font-mono text-slate-400">{selectedDate}</p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${
                  hasExplicitOverride
                    ? 'bg-blue-50 border-blue-200 text-[#2563EB]'
                    : resolvedSelected.source === 'blocked'
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {hasExplicitOverride
                  ? 'Personalizado'
                  : resolvedSelected.source === 'blocked'
                    ? 'Bloqueado'
                    : 'Semana habitual'}
              </span>
            </div>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#0F172A]">Atiendo este día</p>
                <p className="text-xs text-slate-500">
                  Desactivalo si te tomás franco, feriado o no atendés en esta fecha.
                </p>
              </div>
              <input
                type="checkbox"
                checked={selectedDaySchedule.enabled}
                onChange={(e) => toggleSelectedDateEnabled(e.target.checked)}
                className="w-5 h-5 rounded text-[#2563EB] cursor-pointer"
              />
            </label>

            {selectedDaySchedule.enabled ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-[#0F172A]">Franjas para este día</span>
                  {selectedDaySchedule.ranges.length < MAX_RANGES_PER_DAY && (
                    <button
                      type="button"
                      onClick={addSelectedDateRange}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar franja</span>
                    </button>
                  )}
                </div>

                {selectedDaySchedule.ranges.map((range, idx) => {
                  const invalid = timeToMinutes(range.end) <= timeToMinutes(range.start);
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-400 w-14">Franja {idx + 1}</span>
                        <input
                          type="time"
                          value={range.start}
                          onChange={(e) => updateSelectedDateRange(idx, 'start', e.target.value)}
                          className={`h-9 px-2.5 rounded-lg border bg-white text-xs font-mono ${
                            invalid ? 'border-rose-400' : 'border-[#E2E8F0]'
                          }`}
                        />
                        <span className="text-xs text-slate-500">a</span>
                        <input
                          type="time"
                          value={range.end}
                          onChange={(e) => updateSelectedDateRange(idx, 'end', e.target.value)}
                          className={`h-9 px-2.5 rounded-lg border bg-white text-xs font-mono ${
                            invalid ? 'border-rose-400' : 'border-[#E2E8F0]'
                          }`}
                        />
                        {selectedDaySchedule.ranges.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSelectedDateRange(idx)}
                            className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Quitar franja"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {invalid && (
                        <p className="text-[11px] text-rose-600 font-medium pl-16">
                          La hora de fin debe ser mayor a la de inicio.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                Esta fecha figurará como <strong>cerrada</strong> y tus clientes no podrán reservar turnos este día.
              </div>
            )}

            {(hasExplicitOverride || resolvedSelected.source === 'blocked') && (
              <button
                type="button"
                onClick={resetSelectedDayToWeekly}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#2563EB] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Volver al horario semanal habitual para este día</span>
              </button>
            )}

            {hasInvalidRanges && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                Corregí las franjas en rojo antes de guardar.
              </div>
            )}

            <button
              type="button"
              disabled={saving || hasInvalidRanges}
              onClick={onSave}
              className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Guardar cambios del mes</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
