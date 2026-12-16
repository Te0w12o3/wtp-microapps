import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Mail,
  Menu,
  MessageCircle,
  Minus,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { BRAND_DOMAIN, BRAND_NAME, SUPPORT_WHATSAPP } from '../config/brand';
import { PLAN_LIST, formatARS, isPaidPlan, type BillingCycle, type PlanId } from '../config/plans';
import { useAuth } from '../contexts/AuthContext';

const HERO_SLOTS = ['09:00', '10:30', '14:00', '16:30'];

const BUSINESS_TYPES = [
  'Masajes y bienestar',
  'Estética y uñas',
  'Peluquería y barbería',
  'Consultorios y salud',
  'Psicología y nutrición',
  'Entrenamiento y clases',
];

const KEY_FEATURES = [
  {
    icon: Palette,
    tint: 'bg-blue-50 text-[#2563EB] border-blue-100',
    title: 'Tu página con tu logo y colores',
    description:
      'Subí tu foto de portada, tu logo y elegí los colores de tu marca para que tus clientes reserven en un espacio con tu identidad.',
    tag: 'Muro personalizable',
  },
  {
    icon: CalendarCheck2,
    tint: 'bg-emerald-50 text-[#059669] border-emerald-100',
    title: 'Directo a tu Google Calendar',
    description:
      'Conectás tu Gmail una sola vez y cada turno nuevo se agenda automáticamente en tu calendario, bloqueando ese horario al instante.',
    tag: 'Cero turnos duplicados',
  },
  {
    icon: Clock,
    tint: 'bg-blue-50 text-[#2563EB] border-blue-100',
    title: 'Horarios y descansos a tu medida',
    description:
      'Configurá horario cortado (mañana y tarde), descanso entre turnos, días bloqueados y servicios con distintas duraciones sin que se pisen.',
    tag: 'Agenda inteligente',
  },
  {
    icon: Mail,
    tint: 'bg-emerald-50 text-[#059669] border-emerald-100',
    title: 'Confirmaciones automáticas por mail',
    description:
      'Cuando alguien saca un turno le llega su confirmación al correo y a vos te llega el aviso. Sin tener que confirmar uno por uno.',
    tag: 'Avisos al instante',
  },
  {
    icon: Banknote,
    tint: 'bg-amber-50 text-amber-600 border-amber-200',
    title: 'Seña opcional por transferencia',
    description:
      'Elegí si querés pedir seña (porcentaje o monto fijo) con tu Alias o CBU para evitar cancelaciones a último momento.',
    tag: 'Activás cuando querés',
  },
  {
    icon: RefreshCw,
    tint: 'bg-blue-50 text-[#2563EB] border-blue-100',
    title: 'Reprogramá en un clic',
    description:
      '¿Necesitás mover un turno? Cambiá el día u horario libremente desde tu panel y le avisamos automáticamente al cliente por mail.',
    tag: 'Control total',
  },
];

const FAQ_ITEMS = [
  {
    question: `¿Necesito saber de computación para usar ${BRAND_NAME}?`,
    answer:
      'Para nada. En menos de 5 minutos creás tu página de turnos desde el celular o la computadora, cargás tus servicios, horarios, logo y colores, y ya podés compartir tu enlace.',
  },
  {
    question: '¿Cómo se guardan los turnos en mi Google Calendar?',
    answer:
      'Conectás tu cuenta de Gmail una sola vez desde tu panel. Cada vez que un cliente reserva, el turno se agenda automáticamente en tu calendario y ese horario deja de mostrarse disponible.',
  },
  {
    question: '¿Puedo pedir seña para confirmar los turnos?',
    answer:
      'Sí, es totalmente opcional. Desde tu panel podés activarla o desactivarla, definir un porcentaje o un monto fijo y mostrar tu Alias o CBU para que el cliente transfiera y envíe el comprobante por WhatsApp.',
  },
  {
    question: '¿Mis clientes tienen que descargar alguna aplicación?',
    answer:
      'No. Entran a tu enlace desde tu perfil de Instagram o WhatsApp, eligen el servicio y el horario en segundos y reciben la confirmación directa en su mail.',
  },
  {
    question: '¿Con qué medios puedo pagar mi plan y puedo cancelar cuando quiera?',
    answer:
      'Podés pagar con tarjeta de débito, tarjeta de crédito o tu cuenta de Mercado Pago (no hace falta tener cuenta de Mercado Pago para pagar con tarjeta). No hay contratos ni permanencia: cancelás cuando quieras.',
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
              <a href="#beneficios" className="hover:text-[#0F172A] transition-colors">
                Qué incluye
              </a>
              <a href="#como-funciona" className="hover:text-[#0F172A] transition-colors">
                Cómo funciona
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
                  Crear mi agenda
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
              <a href="#beneficios" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Qué incluye
              </a>
              <a href="#como-funciona" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Cómo funciona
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
                    Crear mi agenda gratis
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
                  <CalendarCheck2 className="w-4 h-4 text-[#10B981]" />
                  <span>Agenda online 24/7</span>
                  <span className="w-1 h-1 rounded-full bg-emerald-400" />
                  <span>Conectada a Google Calendar</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] leading-[1.12]">
                  Dejá de coordinar turnos por mensaje. Tu{' '}
                  <span className="text-[#2563EB]">agenda online</span>, lista en minutos.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                  Compartí tu enlace en Instagram o WhatsApp y dejá que tus clientes elijan servicio, día y horario
                  solos. Cada reserva entra directo a tu Google Calendar y manda confirmación automática por mail.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto pt-1">
                  <button
                    type="button"
                    onClick={() => handlePlanSelect('free')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                  >
                    <span>Crear mi agenda gratis</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#precios"
                    className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] font-semibold text-sm transition-colors"
                  >
                    Ver planes y precios
                  </a>
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Empezás gratis sin tarjeta • Listo en 5 minutos • Pagás con débito, crédito o Mercado Pago</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 mt-2 border-t border-[#E2E8F0] w-full">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                      <CalendarCheck2 className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Google Calendar</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Se agenda solo</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                      <Mail className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Mails automáticos</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">A vos y al cliente</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                      <Banknote className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>Seña opcional</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Con tu Alias o CBU</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                      <Check className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>Sin contratos</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Cancelás cuando quieras</p>
                  </div>
                </div>
              </div>

              {/* Hero Interactive Preview */}
              <div className="lg:col-span-5 relative">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xl shadow-slate-200/60 p-5 relative">
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-300 shrink-0" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                      <span className="text-xs font-mono text-slate-500 ml-2 truncate">
                        {BRAND_DOMAIN}/r/masajes-sofia
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-semibold shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                      Turnos en vivo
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
                        Masajes descontracturantes • 60 min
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
                      <span className="uppercase tracking-wider font-semibold text-slate-500">Al confirmar</span>
                      <span className="inline-flex items-center gap-1 text-[#065F46] bg-[#ECFDF5] px-2 py-0.5 rounded-full font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                        Reservado ({selectedSlot} hs)
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 gap-2">
                      <span className="flex items-center gap-1.5">
                        <CalendarCheck2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                        Cae solo en tu Google Calendar
                      </span>
                      <span className="font-semibold text-[#2563EB] shrink-0">Aviso por mail</span>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-2.5 bg-white border border-[#E2E8F0] rounded-xl shadow-lg px-3.5 py-2.5 absolute -bottom-5 right-4">
                  <div className="w-8 h-8 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Sin ida y vuelta</p>
                    <p className="text-sm font-bold text-[#0F172A] leading-none">Turnos 24 hs solos</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Business types strip */}
            <div className="mt-14 pt-8 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 shrink-0">
                Ideal para tu negocio:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {BUSINESS_TYPES.map((rubro) => (
                  <span
                    key={rubro}
                    className="px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-semibold text-slate-700"
                  >
                    {rubro}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2. FEATURES FOR APPOINTMENT BUSINESSES */}
        <section id="beneficios" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Pensado para tu día a día
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-2">
                Todo lo que necesitás para ordenar tus turnos sin complicarte
              </h2>
              <p className="text-base text-slate-600 mt-3">
                Armá tu página de reservas desde el celular en minutos, sin instalar programas ni depender de nadie.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {KEY_FEATURES.map((item) => {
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

        {/* 3. HOW IT WORKS */}
        <section id="como-funciona" className="py-16 lg:py-20 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div className="max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">Simple y rápido</span>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-2">
                  Tu agenda online funcionando en 3 pasos
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] self-start">
                <Sparkles className="w-4 h-4 text-[#2563EB]" />
                <span>Sin conocimientos previos</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '1',
                  tag: '1 MINUTO',
                  title: 'Creás tu cuenta y tu enlace',
                  desc: 'Ingresás con Google o tu mail, elegís el link de tu negocio y subís tu logo, foto de portada y colores.',
                },
                {
                  step: '2',
                  tag: '2 MINUTOS',
                  title: 'Cargás servicios y horarios',
                  desc: 'Definís qué servicios ofrecés, cuánto duran, en qué franjas atendés, si pedís seña y conectás tu Google Calendar.',
                },
                {
                  step: '3',
                  tag: 'LISTO',
                  title: 'Compartís tu link y recibís turnos',
                  desc: 'Ponés el enlace en tu Instagram o WhatsApp. Tus clientes reservan solos y vos te enfocás en atender.',
                },
              ].map((s) => (
                <div key={s.step} className="bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] p-6 space-y-3">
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

        {/* 4. PRICING SECTION */}
        <section id="precios" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Planes claros y accesibles
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-2">
                Se paga solo con el primer turno del mes
              </h2>
              <p className="text-base text-slate-600 mt-2">
                Empezá gratis hoy o elegí un plan sin límites. Podés cambiar o cancelar cuando quieras.
              </p>

              {/* Billing Cycle Toggle */}
              <div className="inline-flex items-center bg-white border border-[#E2E8F0] p-1 rounded-full mt-7 shadow-xs">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-5 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-[#0F172A] text-white shadow-xs'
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
                      ? 'bg-[#0F172A] text-white shadow-xs'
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
                              ? `Un pago anual de ${formatARS(plan.annualTotal)} ARS (-20%)`
                              : 'Pago mensual sin permanencia'}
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

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] font-semibold">
                <CreditCard className="w-3.5 h-3.5 text-[#2563EB]" />
                Tarjeta de débito y crédito
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                Mercado Pago (sin necesidad de tener cuenta)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] font-semibold">
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                Cancelás cuando quieras
              </span>
            </div>
          </div>
        </section>

        {/* 5. GUARANTEE & FAQ */}
        <section id="preguntas" className="py-16 lg:py-24 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div className="text-center sm:text-left">
                <h3 className="text-lg font-bold text-[#0F172A]">Garantía de 30 días</h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Si {BRAND_NAME} no te ahorra tiempo con tus turnos durante el primer mes, te devolvemos el 100% de tu
                  pago sin preguntas ni vueltas.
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

        {/* 6. FINAL CTA */}
        <section className="py-16 bg-[#F8FAFC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-gradient-to-r from-[#004AC6] to-[#2563EB] p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl">
              <div className="max-w-2xl space-y-2 text-center lg:text-left">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                  Listo en 5 minutos
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Empezá a recibir turnos online hoy mismo
                </h2>
                <p className="text-sm sm:text-base text-blue-100">
                  Creá tu cuenta gratis, armá tu página con tu logo y horarios, y compartí tu link con tus clientes.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                <button
                  type="button"
                  onClick={() => handlePlanSelect('free')}
                  className="px-6 py-3.5 rounded-xl bg-white text-[#004AC6] font-bold text-sm hover:bg-blue-50 transition-colors shadow-md cursor-pointer"
                >
                  Crear mi agenda gratis
                </button>
                <a
                  href={SUPPORT_WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Consultar por WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#E2E8F0] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <BrandLogo />
            <span className="text-xs text-slate-500">
              © {new Date().getFullYear()} {BRAND_NAME}. Agenda de turnos online.
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CalendarCheck2 className="w-4 h-4 text-[#2563EB]" />
              Google Calendar automático
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-[#10B981]" />
              Débito, crédito y Mercado Pago
            </span>
            <a
              href={SUPPORT_WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#2563EB] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#10B981]" />
              Soporte por WhatsApp
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
