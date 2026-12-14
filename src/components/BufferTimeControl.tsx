import { useEffect, useState } from 'react';
import { Clock, Loader2, Save } from 'lucide-react';
import { minutesToTime } from '../services/appointments';

interface BufferTimeControlProps {
  bufferMinutes: number;
  sampleDurationMin?: number;
  sampleServiceName?: string;
  saving?: boolean;
  onChangeBufferMinutes: (mins: number) => void;
  onSave?: () => void;
}

const PRESET_MINUTES = [5, 10, 15, 20, 30, 45, 60];

export function BufferTimeControl({
  bufferMinutes,
  sampleDurationMin = 60,
  sampleServiceName,
  saving = false,
  onChangeBufferMinutes,
  onSave,
}: BufferTimeControlProps) {
  const isEnabled = bufferMinutes > 0;
  const [lastPositive, setLastPositive] = useState(bufferMinutes > 0 ? bufferMinutes : 15);

  useEffect(() => {
    if (bufferMinutes > 0) {
      setLastPositive(bufferMinutes);
    }
  }, [bufferMinutes]);

  const handleToggle = () => {
    if (isEnabled) {
      onChangeBufferMinutes(0);
    } else {
      onChangeBufferMinutes(lastPositive > 0 ? lastPositive : 15);
    }
  };

  const handleCustomInput = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(120, parsed));
    setLastPositive(clamped);
    onChangeBufferMinutes(clamped);
  };

  const step = Math.max(5, sampleDurationMin + bufferMinutes);
  const startBase = 9 * 60;
  const previewSlots = [0, 1, 2].map((i) => minutesToTime(startBase + i * step));

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#0F172A]">Tiempo entre turnos</h2>
          </div>
          <p className="text-xs text-slate-500">
            Activá un margen automático entre un cliente y el siguiente (limpieza, descanso o preparación).
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          onClick={handleToggle}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
            isEnabled ? 'bg-[#2563EB]' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              isEnabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {isEnabled ? (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {PRESET_MINUTES.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setLastPositive(mins);
                  onChangeBufferMinutes(mins);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  bufferMinutes === mins
                    ? 'border-2 border-[#2563EB] bg-blue-50 text-[#2563EB]'
                    : 'border-[#E2E8F0] text-slate-600 hover:bg-slate-50'
                }`}
              >
                {mins} min
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="customBufferMins" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              Personalizado:
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="customBufferMins"
                type="number"
                min={1}
                max={120}
                value={bufferMinutes}
                onChange={(e) => handleCustomInput(e.target.value)}
                className="w-20 h-9 px-2.5 rounded-lg border border-[#E2E8F0] text-sm font-mono font-semibold text-[#0F172A]"
              />
              <span className="text-xs text-slate-500">minutos (1–120)</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-slate-600">
          <strong>Desactivado:</strong> los turnos se ofrecen seguidos sin pausa intermedia.
        </div>
      )}

      {/* Live Preview */}
      <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 text-xs text-slate-700 space-y-1">
        <p className="font-semibold text-[#0F172A]">
          Ejemplo ({sampleServiceName ? `${sampleServiceName} • ` : ''}
          {sampleDurationMin} min{isEnabled ? ` + ${bufferMinutes} min` : ', sin descanso'}):
        </p>
        <p className="font-mono text-[#2563EB] font-semibold">
          {previewSlots.join('  →  ')} hs
        </p>
      </div>

      {onSave && (
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Guardar tiempo entre turnos</span>
        </button>
      )}
    </div>
  );
}
