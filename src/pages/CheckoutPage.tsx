import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  FlaskConical,
  Loader2,
  Lock,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PLANS, formatARS, normalizeCycle, type BillingCycle } from '../config/plans';
import { useAuth } from '../contexts/AuthContext';
import { processSandboxCheckout, type PaymentMethodChoice } from '../services/payments';

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUserProfile } = useAuth();

  const initialPlan = searchParams.get('plan') === 'studio' ? 'studio' : 'pro';
  const [selectedPlan, setSelectedPlan] = useState<'pro' | 'studio'>(initialPlan);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(normalizeCycle(searchParams.get('cycle')));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodChoice>('mercadopago');
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const plan = PLANS[selectedPlan];
  const monthlyEquivalent = billingCycle === 'annual' ? plan.annualMonthlyPrice : plan.monthlyPrice;
  const totalToday = billingCycle === 'annual' ? plan.annualTotal : plan.monthlyPrice;
  const annualSavings = plan.monthlyPrice * 12 - plan.annualTotal;

  const handleConfirm = async () => {
    if (!user) return;
    setErrorMsg(null);
    setProcessing(true);
    try {
      await processSandboxCheckout({
        uid: user.uid,
        planId: selectedPlan,
        billingCycle,
        paymentMethod,
      });
      await refreshUserProfile();
      navigate('/dashboard?activated=1', { replace: true });
    } catch {
      setErrorMsg('No pudimos registrar la activación. Verificá tu conexión e intentá nuevamente.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo />

          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-medium">
            <span className="text-slate-600">1. Cuenta ✓</span>
            <span className="text-slate-300">/</span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#2563EB] font-bold">2. Activación de plan</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500">3. Tu Micro-App</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-semibold">
            <Lock className="w-3.5 h-3.5 text-[#10B981]" />
            <span className="hidden sm:inline">Pago cifrado SSL 256-bit</span>
            <span className="sm:hidden">SSL 256-bit</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-6">
        {/* Sandbox Banner */}
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-[#2563EB] flex items-center justify-center shrink-0">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#0F172A]">Modo Prueba Activo</span>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#2563EB] text-[11px] font-bold">
                  Sandbox
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Podés simular la activación de tu membresía sin cargos reales. Listo para conectar Mercado Pago.
              </p>
            </div>
          </div>
          <Link to="/dashboard" className="text-xs font-semibold text-[#2563EB] hover:underline shrink-0">
            Continuar con plan Inicial gratis →
          </Link>
        </div>

        {/* Two Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Plan & Frequency */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Paso 1 de 2</span>
                  <h1 className="text-xl font-bold text-[#0F172A] mt-0.5">Elegí tu plan y frecuencia</h1>
                </div>
                <div className="inline-flex items-center bg-slate-100 border border-[#E2E8F0] p-1 rounded-xl self-start">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      billingCycle === 'monthly' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Mensual
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('annual')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      billingCycle === 'annual' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <span>Anual</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[10px] font-bold">
                      -20%
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(['pro', 'studio'] as const).map((id) => {
                  const p = PLANS[id];
                  const active = selectedPlan === id;
                  const priceShown = billingCycle === 'annual' ? p.annualMonthlyPrice : p.monthlyPrice;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedPlan(id)}
                      className={`text-left rounded-xl p-5 border-2 transition-all relative cursor-pointer ${
                        active
                          ? 'border-[#2563EB] bg-blue-50/30 shadow-sm'
                          : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                      }`}
                    >
                      {p.badge && (
                        <span className="absolute -top-2.5 right-4 px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[10px] font-bold uppercase">
                          {p.badge}
                        </span>
                      )}
                      <div className="flex items-center gap-2.5 mb-2">
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            active ? 'border-[#2563EB] bg-[#2563EB]' : 'border-slate-300 bg-white'
                          }`}
                        >
                          {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                        <span className="font-bold text-base text-[#0F172A]">{p.name}</span>
                      </div>
                      <p className="text-xs text-slate-500 mb-3">{p.tagline}</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-extrabold text-[#0F172A]">{formatARS(priceShown)}</span>
                        <span className="text-xs text-slate-500">ARS / mes</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{p.maxAppsLabel}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Payment Method */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Paso 2 de 2</span>
                  <h2 className="text-xl font-bold text-[#0F172A] mt-0.5">Método de pago seguro</h2>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#065F46] text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                  PCI-DSS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('mercadopago')}
                  className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    paymentMethod === 'mercadopago'
                      ? 'border-[#2563EB] bg-blue-50/30'
                      : 'border-[#E2E8F0] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-2 font-bold text-sm text-[#0F172A]">
                      <Wallet className="w-4 h-4 text-[#009EE3]" />
                      Mercado Pago
                    </span>
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-bold">
                      Recomendado
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Saldo en cuenta, débito inmediato o transferencia sin recargos.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'border-[#2563EB] bg-blue-50/30'
                      : 'border-[#E2E8F0] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A] mb-1.5">
                    <CreditCard className="w-4 h-4 text-[#2563EB]" />
                    <span>Tarjeta de Crédito / Débito</span>
                  </div>
                  <p className="text-xs text-slate-500">Visa, Mastercard o Amex en entorno de prueba seguro.</p>
                </button>
              </div>

              {paymentMethod === 'card' && (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
                  <p className="text-xs text-slate-500">
                    Vista previa del formulario de tarjeta (en modo Sandbox no se envían ni cobran datos reales).
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      disabled
                      value="4509 •••• •••• 8821"
                      className="sm:col-span-2 h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs font-mono text-slate-500"
                    />
                    <input
                      type="text"
                      disabled
                      value="12 / 29"
                      className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs font-mono text-slate-500"
                    />
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#0F172A]">Resumen de orden</h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                  Garantía 30 días
                </span>
              </div>

              <div className="space-y-2.5 text-sm border-y border-slate-100 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">
                    Plan {plan.name} ({billingCycle === 'annual' ? 'Anual' : 'Mensual'})
                  </span>
                  <span className="font-semibold text-[#0F172A]">
                    {formatARS(billingCycle === 'annual' ? plan.monthlyPrice * 12 : plan.monthlyPrice)} ARS
                  </span>
                </div>
                {billingCycle === 'annual' && (
                  <div className="flex items-center justify-between text-[#059669] font-medium">
                    <span>Descuento anual (-20%)</span>
                    <span>-{formatARS(annualSavings)} ARS</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Procesamiento Sandbox</span>
                  <span className="text-[#059669] font-semibold">$0 ARS</span>
                </div>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">
                    Total simulado hoy
                  </span>
                  <span className="text-xs text-slate-500">
                    Equivale a {formatARS(monthlyEquivalent)} ARS / mes
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-extrabold text-[#2563EB]">{formatARS(totalToday)}</span>
                  <span className="text-xs text-slate-500 block">ARS</span>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-slate-700">
                {plan.features
                  .filter((f) => f.included)
                  .map((f) => (
                    <li key={f.label} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>{f.label}</span>
                    </li>
                  ))}
              </ul>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={processing}
                onClick={handleConfirm}
                className="w-full py-3.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Activando membresía...</span>
                  </>
                ) : (
                  <>
                    <span>Confirmar y activar plan</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-slate-400">
                Sin permanencia • Cancelás en 1 clic desde tu panel • Protección SSL 256-bit
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
