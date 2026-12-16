import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarCheck2, Check, Eye, EyeOff, Loader2, Mail, Palette, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { BRAND_NAME } from '../config/brand';
import { PLANS, formatARS, isPaidPlan, normalizeCycle, normalizePlan } from '../config/plans';
import { mapAuthError, useAuth } from '../contexts/AuthContext';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading, loginWithGoogle, loginWithEmail, registerWithEmail } = useAuth();

  const initialMode = searchParams.get('mode') === 'login' ? 'login' : 'register';
  const selectedPlanId = normalizePlan(searchParams.get('plan'));
  const selectedCycle = normalizeCycle(searchParams.get('cycle'));
  const redirectParam = searchParams.get('redirect');
  const selectedPlan = PLANS[selectedPlanId];

  const [mode, setMode] = useState<'register' | 'login'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const destinationAfterAuth = (() => {
    if (isPaidPlan(selectedPlanId)) {
      return `/checkout?plan=${selectedPlanId}&cycle=${selectedCycle}`;
    }
    if (redirectParam && redirectParam.startsWith('/')) {
      return redirectParam;
    }
    return '/dashboard';
  })();

  useEffect(() => {
    if (!loading && user) {
      navigate(destinationAfterAuth, { replace: true });
    }
  }, [loading, user, navigate, destinationAfterAuth]);

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(destinationAfterAuth, { replace: true });
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (mode === 'register' && fullName.trim().length < 2) {
      setErrorMsg('Ingresá tu nombre completo para crear tu cuenta.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Ingresá un correo electrónico válido.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerWithEmail(fullName, email, password);
      } else {
        await loginWithEmail(email, password);
      }
      navigate(destinationAfterAuth, { replace: true });
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const planPrice =
    selectedPlan.id === 'free'
      ? 0
      : selectedCycle === 'annual'
        ? selectedPlan.annualMonthlyPrice
        : selectedPlan.monthlyPrice;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between">
      {/* Top Bar */}
      <header className="w-full border-b border-[#E2E8F0] bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo />
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#2563EB] transition-colors py-1.5 px-3 rounded-lg hover:bg-slate-100"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al inicio</span>
          </Link>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Trust & Selected Plan */}
          <div className="lg:col-span-6 space-y-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse" />
              <span>Tu agenda lista en 5 minutos</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
                {mode === 'register' ? 'Empezá a recibir turnos online con ' : 'Ingresá a tu agenda en '}
                <span className="text-[#2563EB]">{BRAND_NAME}</span>
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-lg">
                Armá tu página de reservas con tu logo y horarios, conectala con tu Google Calendar y dejá que tus
                clientes saquen turno solos las 24 horas.
              </p>
            </div>

            {/* Selected Plan Card */}
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded-md">
                      Plan seleccionado
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                      <Check className="w-3 h-3 text-[#10B981]" />
                      Cancelás cuando quieras
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-[#0F172A] mt-2">Plan {selectedPlan.name}</h2>
                  <p className="text-sm text-slate-500 mt-0.5">{selectedPlan.tagline}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-2xl font-extrabold text-[#0F172A]">{formatARS(planPrice)}</span>
                  <span className="text-xs font-semibold text-slate-500 block">
                    {selectedPlan.id === 'free' ? 'Gratis' : 'ARS / mes'}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <Check className="w-4 h-4 text-[#10B981]" />
                  {selectedPlan.maxAppsLabel}
                </span>
                <Link to="/#precios" className="text-[#2563EB] hover:underline font-semibold">
                  Cambiar plan
                </Link>
              </div>
            </div>

            {/* Key Benefits */}
            <div className="space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] flex items-center justify-center shrink-0">
                  <CalendarCheck2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">Turnos directos a tu Google Calendar</h3>
                  <p className="text-xs text-slate-500">
                    Cada reserva se agenda sola en tu calendario y bloquea el horario automáticamente.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-200 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">Confirmación automática por mail</h3>
                  <p className="text-xs text-slate-500">
                    Tus clientes reciben el resumen de su turno y cualquier cambio de horario al instante.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-200 flex items-center justify-center shrink-0">
                  <Palette className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">Con el estilo de tu negocio</h3>
                  <p className="text-xs text-slate-500">
                    Subí tu logo, foto de portada, colores, servicios y activá seña cuando quieras.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Auth Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl shadow-xl shadow-slate-200/50 p-6 sm:p-8">
              {/* Tabs */}
              <div className="bg-slate-100 p-1 rounded-xl flex items-center mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                  }}
                  className={`w-1/2 py-2 px-3 text-sm rounded-lg transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-[#0F172A] font-bold shadow-sm'
                      : 'text-slate-600 font-medium hover:text-[#0F172A]'
                  }`}
                >
                  Crear cuenta
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                  className={`w-1/2 py-2 px-3 text-sm rounded-lg transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-[#0F172A] font-bold shadow-sm'
                      : 'text-slate-600 font-medium hover:text-[#0F172A]'
                  }`}
                >
                  Iniciar sesión
                </button>
              </div>

              {/* Google OAuth Button */}
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleAuth}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-[#E2E8F0] rounded-xl bg-white hover:bg-slate-50 text-sm font-semibold text-[#0F172A] transition-all shadow-xs disabled:opacity-60 cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continuar con Google</span>
              </button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E2E8F0]" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-slate-500 font-medium">o con tu correo electrónico</span>
                </div>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label htmlFor="fullName" className="block text-xs font-bold text-[#0F172A] uppercase mb-1.5">
                      Nombre completo
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej. Sofía Martínez"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                      required
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="block text-xs font-bold text-[#0F172A] uppercase mb-1.5">
                    Correo electrónico
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@tunegocio.com"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-bold text-[#0F172A] uppercase mb-1.5">
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label="Mostrar contraseña"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {mode === 'register' && (
                    <p className="text-xs text-slate-500 mt-1">Mínimo 6 caracteres.</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>
                        {mode === 'register'
                          ? isPaidPlan(selectedPlanId)
                            ? 'Crear cuenta e ir al pago'
                            : 'Crear cuenta gratis'
                          : 'Iniciar sesión'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                  <span>Sin contratos ni cargos ocultos</span>
                </div>
                <p className="text-[11px] text-slate-400">Cancelás o cambiás de plan cuando quieras desde tu panel.</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            © {new Date().getFullYear()} {BRAND_NAME} • Agenda de turnos online
          </span>
          <span>Pagos con débito, crédito y Mercado Pago</span>
        </div>
      </footer>
    </div>
  );
}
