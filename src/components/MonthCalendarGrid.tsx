import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export type CalendarDayTone = 'default' | 'override' | 'closed' | 'busy';

interface MonthCalendarGridProps {
  year: number;
  month: number;
  selectedDate: string;
  todayISO: string;
  disablePast?: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToday?: () => void;
  onSelectDate: (isoDate: string) => void;
  getDayTone?: (isoDate: string) => CalendarDayTone;
  renderDayMeta?: (isoDate: string) => ReactNode;
}

function toISO(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function MonthCalendarGrid({
  year,
  month,
  selectedDate,
  todayISO,
  disablePast = false,
  onPrevMonth,
  onNextMonth,
  onGoToday,
  onSelectDate,
  getDayTone,
  renderDayMeta,
}: MonthCalendarGridProps) {
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first offset: Sun(0) -> 6, Mon(1) -> 0 ...
  const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;

  const cells: (string | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toISO(year, month, d));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevMonth}
            className="p-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h3 className="text-sm sm:text-base font-bold text-[#0F172A] min-w-[150px] text-center">
            {MONTH_NAMES_ES[month]} {year}
          </h3>
          <button
            type="button"
            onClick={onNextMonth}
            className="p-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {onGoToday && (
          <button
            type="button"
            onClick={onGoToday}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Hoy
          </button>
        )}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_HEADERS.map((w) => (
          <div key={w} className="py-1 text-[11px] font-bold uppercase text-slate-400">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((iso, idx) => {
          if (!iso) {
            return <div key={`blank-${idx}`} className="h-14 sm:h-16" />;
          }
          const dayNum = Number(iso.slice(8, 10));
          const isSelected = iso === selectedDate;
          const isToday = iso === todayISO;
          const isPast = iso < todayISO;
          const disabled = disablePast && isPast;
          const tone = getDayTone ? getDayTone(iso) : 'default';

          const toneClass = isSelected
            ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-sm'
            : tone === 'override'
              ? 'bg-blue-50/80 border-blue-200 text-[#0F172A] hover:border-[#2563EB]'
              : tone === 'closed'
                ? 'bg-slate-100/80 border-slate-200 text-slate-400 hover:border-slate-300'
                : tone === 'busy'
                  ? 'bg-[#ECFDF5]/70 border-[#A7F3D0] text-[#0F172A] hover:border-[#10B981]'
                  : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-blue-300';

          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(iso)}
              className={`h-14 sm:h-16 p-1.5 rounded-xl border flex flex-col items-center justify-between transition-all text-left ${toneClass} ${
                isToday && !isSelected ? 'ring-2 ring-[#2563EB]/35' : ''
              } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span
                className={`text-xs font-bold leading-none ${
                  tone === 'closed' && !isSelected ? 'line-through' : ''
                }`}
              >
                {dayNum}
              </span>
              <div className="w-full flex items-center justify-center overflow-hidden">
                {renderDayMeta ? renderDayMeta(iso) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
