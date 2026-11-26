import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cloud,
  CreditCard,
  Database,
  FileText,
  Lock,
  Menu,
  Minus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { BRAND_DOMAIN, BRAND_NAME, SUPPORT_WHATSAPP } from '../config/brand';
import { PLAN_LIST, formatARS, isPaidPlan, type BillingCycle, type PlanId } from '../config/plans';
import { useAuth } from '../contexts/AuthContext';

const HERO_SLOTS = ['09:00', '10:30', '14:00', '16:30'];

const SECURITY_PILLARS = [
  {
    icon: Cloud,
    tint: 'bg-blue-50 text-[#2563EB] border-blue-100',
    title: 'Infraestructura Google Cloud',
    description:
      'Servidores dedicados de alta velocidad en la nube de Google, con respaldos automáticos diarios y redundancia global.',
    tag: 'Certificación Tier-3',
  },
  {
    icon: CreditCard,
    tint: 'bg-emerald-50 text-[#059669] border-emerald-100',
    title: 'Pagos protegidos',
    description:
      'Integraciones preparadas para pasarelas certificadas PCI-DSS. Cobrá señas y membresías sin exponer datos sensibles.',
    tag: 'Cifrado Tokenizado',
  },
  {
    icon: Database,
    tint: 'bg-blue-50 text-[#2563EB] border-blue-100',
    title: 'Tus datos son tuyos',
    description:
      'Exportá tu cartera de clientes, reservas y notas en cualquier momento. Privacidad estricta sin venta de información.',
    tag: 'Control Total',
  },
  {
    icon: Activity,
    tint: 'bg-emerald-50 text-[#059669] border-emerald-100',
    title: 'Disponibilidad 99.9%',
    description:
      'Monitoreo continuo 24/7 y arquitectura serverless con tolerancia a fallos para que tus clientes reserven siempre.',
    tag: 'SLA Garantizado',
  },
];

const FAQ_ITEMS = [
  {
    question: `¿Necesito conocimientos técnicos para usar ${BRAND_NAME}?`,
    answer:
      'Ninguno. Diseñamos cada micro-app para que esté lista para usar en menos de 5 minutos, guiándote paso a paso sin escribir una sola línea de código desde tu computadora o celular.',
  },
  {
    question: '¿Cómo funciona la sincronización con Google Calendar?',
    answer:
      'Conectás tu cuenta de Google con un clic mediante autorización oficial segura. Cuando un cliente reserva un turno, se agenda al instante en tu calendario y bloquea ese horario para evitar superposiciones.',
  },
  {
    question: '¿Puedo cancelar mi suscripción en cualquier momento?',
    answer:
      'Sí. No existen contratos forzados ni cláusulas de permanencia. Podés cambiar de plan o cancelar desde tu panel de usuario en cualquier momento con un solo clic.',
  },
  {
    question: '¿Mis clientes tienen que descargar alguna aplicación para reservar?',
    answer:
      'No. Tus clientes ingresan a tu enlace directo desde cualquier navegador (Instagram, WhatsApp, Chrome o Safari) sin instalar nada ni crearse cuentas engorrosas.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedSlot, setSelectedSlot] = useState('09:00');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handlePlanSelect = (planId: PlanId) => {
    if (!user) {
      navigate(`/auth?mode=register&plan=${planId}&cycle=${billingCycle}`);
      return;
    }
    if (isPaidPlan(planId)) {
      navigate(`/checkout?plan=${planId}&cycle=${billingCycle}`);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A]">
      {/* Fixed Navbar */}
      <header className="fixed top-0 left-0 w-full z-50 bg-white/90 backdrop-blur-xl border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <BrandLogo />
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a href="#micro-apps" className="hover:text-[#0F172A] transition-colors">
                Micro-Apps
              </a>
              <a href="#seguridad" className="hover:text-[#0F172A] transition-colors">
                Seguridad
              </a>
              <a href="#precios" className="hover:text-[#0F172A] transition-colors">
                Precios
              </a>
              <a href="#preguntas" className="hover:text-[#0F172A] transition-colors">
                Preguntas
              </a>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <span>Ir a mi panel</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth?mode=login"
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-slate-100 transition-colors"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  Crear cuenta
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg border border-[#E2E8F0] text-slate-700 hover:bg-slate-50"
            aria-label="Abrir menú"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
              <a href="#micro-apps" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Micro-Apps
              </a>
              <a href="#seguridad" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Seguridad
              </a>
              <a href="#precios" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Precios
              </a>
              <a href="#preguntas" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Preguntas
              </a>
            </div>
            <div className="pt-2 border-t border-[#E2E8F0] flex flex-col gap-2">
              {user ? (
                <Link
                  to="/dashboard"
                  className="w-full text-center px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold"
                >
                  Ir a mi panel
                </Link>
              ) : (
                <>
                  <Link
                    to="/auth?mode=login"
                    className="w-full text-center px-4 py-2.5 rounded-lg border border-[#E2E8F0] text-sm font-semibold text-[#0F172A]"
                  >
                    Iniciar sesión
                  </Link>
                  <Link
                    to="/auth?mode=register"
                    className="w-full text-center px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold"
                  >
                    Crear cuenta gratis
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="pt-16">
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F8FAFC] to-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 flex flex-col items-start gap-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46]">
                  <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                  <span>Infraestructura Google Cloud</span>
                  <span className="w-1 h-1 rounded-full bg-emerald-400" />
                  <span>Cifrado SSL 256-bit</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] leading-[1.12]">
                  Tu negocio con <span className="text-[#2563EB]">micro-apps</span> profesionales, listas en minutos.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                  Creá tu cuenta, elegí tu plan y activá herramientas listas para usar, como tu propia agenda de turnos
                  con sincronización en tiempo real a Google Calendar y gestión simple de clientes.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto pt-1">
                  <button
                    type="button"
                    onClick={() => handlePlanSelect('pro')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                  >
                    <span>Comenzar ahora</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#precios"
                    className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] font-semibold text-sm transition-colors"
                  >
                    Ver precios
                  </a>
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Sin tarjeta requerida para empezar • Cancelás cuando quieras • Setup en 2 minutos</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 mt-2 border-t border-[#E2E8F0] w-full">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                      <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>SSL 256-bit</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Conexión cifrada</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                      <Cloud className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Google Cloud</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Red global 99.9%</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                      <Check className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>Sin contratos</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Baja en 1 clic</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                      <RefreshCw className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>Sincro doble</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">0 turnos duplicados</p>
                  </div>
                </div>
              </div>

              {/* Hero UI Mockup */}
              <div className="lg:col-span-5 relative">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xl shadow-slate-200/60 p-5 relative">
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-300 shrink-0" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                      <span className="text-xs font-mono text-slate-500 ml-2 truncate">
                        {BRAND_DOMAIN}/masajes-sofia
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-semibold shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                      Google Calendar En Vivo
                    </span>
                  </div>

                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] mb-4">
                    <div className="w-11 h-11 rounded-full bg-blue-100 text-[#2563EB] font-bold flex items-center justify-center shrink-0">
                      SM
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-bold text-[#0F172A] truncate">Espacio Bienestar Sofía</p>
                        <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        Masajes descontracturantes • Turnos de 60 min
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-sm font-semibold text-[#0F172A]">Jueves disponible</span>
                    <span className="text-xs font-medium text-[#2563EB]">Tocá un horario para probar</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {HERO_SLOTS.map((slot) => {
                      const active = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-between transition-all cursor-pointer border ${
                            active
                              ? 'bg-[#2563EB] text-white border-[#1D4ED8] shadow-sm'
                              : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-blue-300'
                          }`}
                        >
                          <span className="font-mono">{slot} hs</span>
                          {active ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <span className="text-[11px] text-slate-500 font-normal">Libre</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="uppercase tracking-wider font-semibold text-slate-500">Resumen del turno</span>
                      <span className="inline-flex items-center gap-1 text-[#065F46] bg-[#ECFDF5] px-2 py-0.5 rounded-full font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                        Sincronizado ({selectedSlot} hs)
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <CalendarCheck2 className="w-4 h-4 text-[#2563EB]" />
                        Agendado automático en Calendar
                      </span>
                      <span className="font-semibold text-[#2563EB]">Confirmación WhatsApp</span>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-2.5 bg-white border border-[#E2E8F0] rounded-xl shadow-lg px-3.5 py-2.5 absolute -bottom-5 right-4">
                  <div className="w-8 h-8 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Este mes</p>
                    <p className="text-sm font-bold text-[#0F172A] leading-none">+142 Turnos sin mensajes</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. SECURITY SECTION */}
        <section id="seguridad" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">Máxima tranquilidad</span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-2">
                Protección corporativa pensada para tu tranquilidad
              </h2>
              <p className="text-base text-slate-600 mt-3">
                Tu negocio y tus clientes protegidos por estándares internacionales de seguridad desde el primer día.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {SECURITY_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className={`w-11 h-11 rounded-lg border flex items-center justify-center mb-4 ${item.tint}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#059669] pt-2 border-t border-slate-100">
                      <Check className="w-4 h-4" />
                      <span>{item.tag}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. MICRO-APPS CATALOG */}
        <section id="micro-apps" className="py-16 lg:py-24 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div className="max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">Ecosistema modular</span>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-2">
                  Herramientas especializadas, sin complejidad técnica
                </h2>
                <p className="text-base text-slate-600 mt-2">
                  Activá solo lo que tu negocio necesita hoy. Nuevas micro-apps se suman periódicamente a tu cuenta.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] self-start">
                <Sparkles className="w-4 h-4 text-[#2563EB]" />
                <span>1 Micro-App Lista • 2 en Desarrollo</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Flagship */}
              <div className="bg-white rounded-2xl border-2 border-[#2563EB]/25 shadow-md p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-sm">
                      <CalendarCheck2 className="w-6 h-6" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                      Disponible
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-[#0F172A]">Agenda de Turnos + Google Calendar</h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Tu link público de reservas sincronizado con tu Google Calendar personal para evitar mensajes y
                      turnos superpuestos.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs text-slate-700">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>Bloqueo automático de horarios ocupados</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>Confirmación directa por WhatsApp</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span>Preparado para cobro de señas</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanSelect('pro')}
                  className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Crear mi agenda ahora</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Upcoming 1 */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                      <FileText className="w-6 h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-[#E2E8F0] text-slate-600 text-xs font-semibold">
                      Próximamente
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#0F172A]">Presupuestos Express</h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Generador de cotizaciones PDF profesionales desde el celular en 30 segundos con enlace de
                      aprobación para tus clientes.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span>PDF con tu logo y marca</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span>Seguimiento de aceptado / pendiente</span>
                    </div>
                  </div>
                </div>
                <div className="w-full py-3 px-4 rounded-xl bg-slate-100 text-slate-500 text-sm font-semibold text-center flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>Incluida al lanzarse</span>
                </div>
              </div>

              {/* Upcoming 2 */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                      <Wallet className="w-6 h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-[#E2E8F0] text-slate-600 text-xs font-semibold">
                      Próximamente
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#0F172A]">Gestión de Señas y Clientes</h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Anticipos automáticos para reducir ausentismo y ficha rápida con historial y notas de cada
                      cliente.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span>Historial de sesiones y preferencias</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span>Control de señas acreditadas</span>
                    </div>
                  </div>
                </div>
                <div className="w-full py-3 px-4 rounded-xl bg-slate-100 text-slate-500 text-sm font-semibold text-center flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>Incluida al lanzarse</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. HOW IT WORKS */}
        <section className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">Simple y rápido</span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] mt-2">
                En marcha en tres pasos transparentes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '1',
                  tag: '30 SEGUNDOS',
                  title: 'Creás tu cuenta',
                  desc: 'Registrate con tu correo o Google en un clic. Tu espacio privado se genera al instante.',
                },
                {
                  step: '2',
                  tag: 'FLEXIBLE',
                  title: 'Elegís tu plan',
                  desc: 'Arrancá gratis o activá una membresía profesional según el volumen de tu negocio.',
                },
                {
                  step: '3',
                  tag: 'LISTO PARA USAR',
                  title: 'Configurás y compartís tu micro-app',
                  desc: 'Definís tu enlace personalizado y lo compartís en Instagram, WhatsApp o tu web.',
                },
              ].map((s) => (
                <div key={s.step} className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-full bg-[#2563EB] text-white font-bold text-sm flex items-center justify-center">
                      {s.step}
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-slate-500">{s.tag}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A]">{s.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. PRICING SECTION */}
        <section id="precios" className="py-16 lg:py-24 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Planes claros y flexibles
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-2">
                Inversión accesible que se paga con tu primer cliente
              </h2>
              <p className="text-base text-slate-600 mt-2">
                Elegí un plan para crear tu cuenta y lanzar tu micro-app. Podés cambiar o cancelar cuando quieras.
              </p>

              {/* Billing Cycle Toggle */}
              <div className="inline-flex items-center bg-slate-100 border border-[#E2E8F0] p-1 rounded-full mt-7">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-5 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  Mensual
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`px-5 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    billingCycle === 'annual'
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <span>Anual</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold">
                    Ahorrá 20%
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {PLAN_LIST.map((plan) => {
                const displayPrice =
                  plan.id === 'free'
                    ? 0
                    : billingCycle === 'annual'
                      ? plan.annualMonthlyPrice
                      : plan.monthlyPrice;

                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between relative bg-white transition-shadow ${
                      plan.highlighted
                        ? 'border-2 border-[#2563EB] shadow-xl shadow-blue-900/5'
                        : 'border border-[#E2E8F0] shadow-xs hover:shadow-md'
                    }`}
                  >
                    {plan.badge && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#2563EB] text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-sm">
                        {plan.badge}
                      </div>
                    )}

                    <div className="space-y-5">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                          {plan.eyebrow}
                        </span>
                        <h3 className="text-2xl font-bold text-[#0F172A] mt-1">{plan.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{plan.tagline}</p>
                      </div>

                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-4xl font-extrabold tracking-tight text-[#0F172A]">
                            {formatARS(displayPrice)}
                          </span>
                          <span className="text-sm text-slate-500">
                            {plan.id === 'free' ? '/ mes' : 'ARS / mes'}
                          </span>
                        </div>
                        <p className="text-xs text-[#059669] font-medium mt-1">
                          {plan.id === 'free'
                            ? 'Gratis para empezar sin tarjeta'
                            : billingCycle === 'annual'
                              ? `Facturado ${formatARS(plan.annualTotal)} ARS por año (-20%)`
                              : 'Facturación mensual flexible'}
                        </p>
                      </div>

                      <div className="h-px bg-slate-100" />

                      <ul className="space-y-2.5 text-sm">
                        {plan.features.map((feat) => (
                          <li
                            key={feat.label}
                            className={`flex items-start gap-2.5 ${
                              feat.included ? 'text-[#0F172A]' : 'text-slate-400'
                            }`}
                          >
                            {feat.included ? (
                              <span className="w-5 h-5 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0 mt-0.5">
                                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                              </span>
                            ) : (
                              <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center shrink-0 mt-0.5">
                                <Minus className="w-3.5 h-3.5" />
                              </span>
                            )}
                            <span className={feat.included ? '' : 'line-through'}>{feat.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePlanSelect(plan.id)}
                      className={`mt-8 w-full py-3.5 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                        plan.highlighted
                          ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-md shadow-blue-600/20'
                          : 'bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] border border-[#E2E8F0]'
                      }`}
                    >
                      {plan.ctaLabel}
                    </button>
                  </div>
                );
              })}
            </div>

            <p className="text-center text-xs text-slate-500 mt-8">
              Precios de prueba editables en pesos argentinos (ARS). Sin permanencia • Cancelás cuando quieras •
              Infraestructura Google Cloud.
            </p>
          </div>
        </section>

        {/* 6. GUARANTEE & FAQ */}
        <section id="preguntas" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div className="text-center sm:text-left">
                <h3 className="text-lg font-bold text-[#0F172A]">Garantía de Satisfacción de 30 Días</h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Si {BRAND_NAME} no simplifica la gestión de tus turnos durante tu primer mes, te devolvemos el 100%
                  de tu membresía sin preguntas ni trámites engorrosos.
                </p>
              </div>
            </div>

            <div>
              <div className="text-center mb-8">
                <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">Respuestas claras</span>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">Preguntas Frecuentes</h2>
              </div>

              <div className="space-y-3">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.question} className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between p-5 text-left cursor-pointer hover:bg-slate-50/70 transition-colors"
                      >
                        <span className="text-sm sm:text-base font-semibold text-[#0F172A] pr-4">{item.question}</span>
                        <ChevronDown
                          className={`w-5 h-5 text-slate-500 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180 text-[#2563EB]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 7. FINAL CTA */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-gradient-to-r from-[#004AC6] to-[#2563EB] p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl">
              <div className="max-w-2xl space-y-2 text-center lg:text-left">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                  Comenzá en menos de 2 minutos
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Empezá a automatizar tu negocio hoy mismo
                </h2>
                <p className="text-sm sm:text-base text-blue-100">
                  Creá tu cuenta gratuita, elegí tu plan cuando estés listo y lanzá tu primera micro-app con respaldo
                  profesional.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                <button
                  type="button"
                  onClick={() => handlePlanSelect('free')}
                  className="px-6 py-3.5 rounded-xl bg-white text-[#004AC6] font-bold text-sm hover:bg-blue-50 transition-colors shadow-md cursor-pointer"
                >
                  Crear cuenta gratis
                </button>
                <a
                  href={SUPPORT_WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm text-center transition-colors"
                >
                  Hablar con un asesor
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <BrandLogo />
            <span className="text-xs text-slate-500">
              © {new Date().getFullYear()} {BRAND_NAME}. Todos los derechos reservados.
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              SSL 256-bit Verified
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cloud className="w-4 h-4 text-[#2563EB]" />
              Google Cloud Hosted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#10B981]" />
              Pagos Verificados
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
