import { Banknote, CheckCircle2, Loader2, Save } from 'lucide-react';
import { formatARS } from '../config/plans';
import { calculateDepositAmount, type DepositConfig } from '../services/microapps';

interface DepositConfigCardProps {
  depositConfig: DepositConfig;
  sampleServiceName?: string;
  sampleServicePrice?: number;
  saving: boolean;
  onChange: (next: DepositConfig) => void;
  onSave: () => Promise<void>;
}

const PCT_PRESETS = [20, 30, 50];
const FIXED_PRESETS = [5000, 10000, 15000];

export function DepositConfigCard({
  depositConfig,
  sampleServiceName,
  sampleServicePrice = 25000,
  saving,
  onChange,
  onSave,
}: DepositConfigCardProps) {
  const sampleDeposit = calculateDepositAmount(sampleServicePrice, depositConfig);
  const missingAccountInfo =
    depositConfig.enabled && !depositConfig.alias.trim() && !depositConfig.cbu.trim();

  const patch = (partial: Partial<DepositConfig>) => {
    onChange({ ...depositConfig, ...partial });
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">Seña por transferencia</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Elegí si tus clientes deben abonar una seña para confirmar el turno. Si la activás, las
              reservas ingresan como <strong>Pendiente de seña</strong> hasta que apruebes el comprobante.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={depositConfig.enabled}
          onClick={() => patch({ enabled: !depositConfig.enabled })}
          className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer shrink-0 self-start ${
            depositConfig.enabled
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
              : 'bg-slate-50 border-[#E2E8F0] text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              depositConfig.enabled ? 'bg-[#10B981]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                depositConfig.enabled ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </span>
          <span>{depositConfig.enabled ? 'Seña activada' : 'Sin seña'}</span>
        </button>
      </div>

      {depositConfig.enabled ? (
        <div className="space-y-5 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tipo de seña */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase text-[#0F172A]">Modo de cálculo</label>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      type: 'percentage',
                      value: depositConfig.type === 'percentage' ? depositConfig.value : 30,
                    })
                  }
                  className={`py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    depositConfig.type === 'percentage'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  Porcentaje (%)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      type: 'fixed',
                      value: depositConfig.type === 'fixed' ? depositConfig.value : 5000,
                    })
                  }
                  className={`py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    depositConfig.type === 'fixed'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  Monto fijo ($)
                </button>
              </div>
            </div>

            {/* Valor de seña */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase text-[#0F172A]">
                {depositConfig.type === 'percentage' ? 'Porcentaje a señar (%)' : 'Monto fijo (ARS)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={depositConfig.type === 'percentage' ? 1 : 0}
                  max={depositConfig.type === 'percentage' ? 100 : 10000000}
                  step={depositConfig.type === 'percentage' ? 5 : 500}
                  value={depositConfig.value}
                  onChange={(e) => patch({ value: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-28 h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm font-mono font-bold text-[#0F172A]"
                />
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(depositConfig.type === 'percentage' ? PCT_PRESETS : FIXED_PRESETS).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => patch({ value: preset })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        depositConfig.value === preset
                          ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                          : 'bg-white border-[#E2E8F0] text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {depositConfig.type === 'percentage' ? `${preset}%` : formatARS(preset)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Live deposit preview */}
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-950">
            <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Ejemplo para <strong>{sampleServiceName || 'tu servicio'}</strong> ({formatARS(sampleServicePrice)} ARS):
              el cliente deberá transferir <strong className="font-mono">{formatARS(sampleDeposit)} ARS</strong> de seña.
            </span>
          </div>

          {/* Transfer details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                Alias (MP / Banco)
              </label>
              <input
                type="text"
                value={depositConfig.alias}
                onChange={(e) => patch({ alias: e.target.value })}
                placeholder="Ej. masajes.sofia.mp"
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                CBU / CVU (opcional)
              </label>
              <input
                type="text"
                value={depositConfig.cbu}
                onChange={(e) => patch({ cbu: e.target.value })}
                placeholder="00000031000..."
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                Titular de la cuenta
              </label>
              <input
                type="text"
                value={depositConfig.holderName}
                onChange={(e) => patch({ holderName: e.target.value })}
                placeholder="Ej. Sofía Gómez"
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
              Instrucciones para el cliente
            </label>
            <textarea
              rows={2}
              value={depositConfig.instructions}
              onChange={(e) => patch({ instructions: e.target.value })}
              placeholder="Ej. Transferí la seña dentro de las próximas 2 hs y enviá el comprobante por WhatsApp."
              className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm resize-none"
            />
          </div>

          {missingAccountInfo && (
            <p className="text-xs font-medium text-amber-700">
              Completá al menos un Alias o CBU/CVU para que tus clientes sepan adónde transferir la seña.
            </p>
          )}
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-slate-600">
          Los turnos se confirman automáticamente sin pedir transferencia previa. Podés activar la seña en cualquier momento.
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Guardar configuración de seña</span>
        </button>
      </div>
    </div>
  );
}
