import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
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
import {
  processSandboxCheckout,
  startMercadoPagoCheckout,
  type PaymentMethodChoice,
} from '../services/payments';

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUserProfile } = useAuth();

  const initialPlan = searchParams.get('plan') === 'studio' ? 'studio' : 'pro';
  const mpStatus = searchParams.get('status');
  const [selectedPlan, setSelectedPlan] = useState<'pro' | 'studio'>(initialPlan);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(normalizeCycle(searchParams.get('cycle')));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodChoice>('mercadopago');
  const [processing, setProcessing] = useState(false);
  const [mpNotConfigured, setMpNotConfigured] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const plan = PLANS[selectedPlan];
  const monthlyEquivalent = billingCycle === 'annual' ? plan.annualMonthlyPrice : plan.monthlyPrice;
  const totalToday = billingCycle === 'annual' ? plan.annualTotal : plan.monthlyPrice;
  const annualSavings = plan.monthlyPrice * 12 - plan.annualTotal;

  const handleRealMercadoPago = async () => {
    if (!user) return;
    setErrorMsg(null);
    setMpNotConfigured(false);
    setProcessing(true);
    try {
      const { initPoint } = await startMercadoPagoCheckout({
        planId: selectedPlan,
        billingCycle,
      });
      window.location.href = initPoint;
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'MP_NOT_CONFIGURED') {
        setMpNotConfigured(true);
      } else {
        setErrorMsg('No pudimos iniciar el checkout de Mercado Pago. Podés reintentar o usar el modo prueba.');
      }
      setProcessing(false);
    }
  };

  const handleSandboxConfirm = async () => {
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
        {mpStatus === 'failure' && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>El pago en Mercado Pago no se completó o fue cancelado. Podés intentar nuevamente cuando quieras.</span>
          </div>
        )}
        {mpStatus === 'pending' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-sm text-amber-900">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Tu pago está pendiente de acreditación. Ni bien Mercado Pago lo apruebe se activará tu plan.</span>
          </div>
        )}

        {/* Info Banner */}
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-[#2563EB] flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold text-[#0F172A]">Checkout integrado con Mercado Pago + Modo Prueba</span>
              <p className="text-xs text-slate-600 mt-0.5">
                Si configuraste `MP_ACCESS_TOKEN` en Vercel, el botón principal abre Mercado Pago real; si todavía estás
                probando localmente, podés activar en 1 clic sin cargo.
              </p>
            </div>
          </div>
          <Link to="/dashboard" className="text-xs font-semibold text-[#2563EB] hover:underline shrink-0">
            Volver a mi panel →
          </Link>
        </div>

        {/* Two Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1 */}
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

            {/* Step 2 */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Paso 2 de 2</span>
                  <h2 className="text-xl font-bold text-[#0F172A] mt-0.5">Método de pago</h2>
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
                      Checkout Pro
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Saldo en cuenta, débito, crédito o transferencia vía Checkout Pro oficial.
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
                    <span>Simulación rápida (Sandbox)</span>
                  </div>
                  <p className="text-xs text-slate-500">Para probar la activación sin ingresar datos reales.</p>
                </button>
              </div>
            </section>
          </div>

          {/* Right Column */}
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
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">
                    Total a pagar
                  </span>
                  <span className="text-xs text-slate-500">Equivale a {formatARS(monthlyEquivalent)} ARS / mes</span>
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

              {mpNotConfigured && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                  <p className="font-bold">Mercado Pago todavía no está configurado en este entorno</p>
                  <p>
                    Cargá <code>MP_ACCESS_TOKEN</code> y <code>FIREBASE_SERVICE_ACCOUNT_JSON</code> en Vercel (ver{' '}
                    <code>docs/DEPLOY_VERCEL.md</code>), o usá el botón de prueba debajo para activar el plan ahora.
                  </p>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-2.5">
                {paymentMethod === 'mercadopago' && (
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleRealMercadoPago}
                    className="w-full py-3.5 px-4 rounded-xl bg-[#009EE3] hover:bg-[#0088C7] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {processing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Pagar con Mercado Pago</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  disabled={processing}
                  onClick={handleSandboxConfirm}
                  className={`w-full py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer ${
                    paymentMethod === 'card' || mpNotConfigured
                      ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-md shadow-blue-600/20'
                      : 'bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] border border-[#E2E8F0]'
                  }`}
                >
                  <FlaskConical className="w-4 h-4" />
                  <span>Simular activación ahora (Modo Prueba)</span>
                </button>
              </div>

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
