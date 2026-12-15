import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  LogOut,
  Palette,
  PauseCircle,
  PlayCircle,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { BRAND_DOMAIN, BRAND_NAME } from '../config/brand';
import { PLANS, formatARS } from '../config/plans';
import { useAuth } from '../contexts/AuthContext';
import {
  createMicroApp,
  deleteMicroApp,
  getUserMicroApps,
  sanitizeSlug,
  toggleMicroAppStatus,
  type MicroAppItem,
  type MicroAppType,
} from '../services/microapps';
import { getUserPayments, type PaymentRecord } from '../services/payments';

const APP_TYPE_LABELS: Record<MicroAppType, string> = {
  appointments: 'Agenda de Turnos + Google Calendar',
  quotes: 'Presupuestos Express',
  deposits: 'Gestión de Señas y Clientes',
};

export function DashboardPage() {
  const { user, profile, logout, refreshUserProfile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [apps, setApps] = useState<MicroAppItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [busyAppId, setBusyAppId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [appName, setAppName] = useState('');
  const [appSlug, setAppSlug] = useState('');
  const [appType, setAppType] = useState<MicroAppType>('appointments');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const justActivated = searchParams.get('activated') === '1';
  const currentPlan = PLANS[profile?.plan ?? 'free'];
  const reachedAppLimit = apps.length >= currentPlan.maxApps;

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [appsList, paymentsList] = await Promise.all([
        getUserMicroApps(user.uid),
        getUserPayments(user.uid),
      ]);
      setApps(appsList);
      setPayments(paymentsList);
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    if (!justActivated || !user) return;
    refreshUserProfile();
    const timer = setTimeout(() => {
      refreshUserProfile();
      loadDashboardData();
    }, 2500);
    return () => clearTimeout(timer);
  }, [justActivated, user, refreshUserProfile, loadDashboardData]);

  const handleNameChange = (value: string) => {
    setAppName(value);
    setAppSlug(sanitizeSlug(value));
  };

  const handleOpenCreate = () => {
    setCreateError(null);
    setModalOpen(true);
  };

  const handleCreateApp = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (reachedAppLimit) {
      setCreateError(`Tu plan ${currentPlan.name} permite hasta ${currentPlan.maxApps} micro-app.`);
      return;
    }
    setCreateError(null);
    setCreating(true);
    try {
      const created = await createMicroApp({
        ownerId: user.uid,
        ownerPlan: profile?.plan ?? 'free',
        name: appName,
        slug: appSlug,
        type: appType,
      });
      setApps((prev) => [created, ...prev]);
      setAppName('');
      setAppSlug('');
      setModalOpen(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'No se pudo crear la micro-app.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (item: MicroAppItem) => {
    const nextStatus = item.status === 'active' ? 'paused' : 'active';
    setBusyAppId(item.id);
    try {
      await toggleMicroAppStatus(item.id, item.slug, nextStatus);
      setApps((prev) => prev.map((a) => (a.id === item.id ? { ...a, status: nextStatus } : a)));
    } finally {
      setBusyAppId(null);
    }
  };

  const handleDeleteApp = async (item: MicroAppItem) => {
    if (!window.confirm(`¿Eliminar "${item.name}"? Esta acción liberará el enlace /r/${item.slug}.`)) {
      return;
    }
    setBusyAppId(item.id);
    try {
      await deleteMicroApp(item.id, item.slug);
      setApps((prev) => prev.filter((a) => a.id !== item.id));
    } finally {
      setBusyAppId(null);
    }
  };

  const copyLink = (slug: string) => {
    const fullUrl = `${window.location.origin}/r/${slug}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo to="/" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              Plan {currentPlan.name} • Activo
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block text-right">
              <p className="text-xs font-semibold text-[#0F172A]">{profile?.displayName ?? user?.email}</p>
              <p className="text-[11px] text-slate-500">{profile?.email ?? user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {justActivated && (
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
              <p className="text-sm font-medium text-[#065F46]">
                ¡Tu plan <strong>{currentPlan.name}</strong> quedó activo! Ya podés crear y administrar tus Micro-Apps.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="text-[#065F46] hover:opacity-75 cursor-pointer"
              aria-label="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Header & Primary CTA */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Panel de Operaciones
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] mt-2">
              Mi Espacio de Micro-Apps
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Hola, {profile?.displayName ?? 'Profesional'}. Creá, configurá y compartí tus herramientas desde aquí.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-md shadow-blue-600/20 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Crear nueva Micro-App</span>
          </button>
        </div>

        {/* 3 Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Membresía vigente</span>
              <h2 className="text-xl font-bold text-[#0F172A] mt-1">Plan {currentPlan.name}</h2>
              <p className="text-xs text-slate-500 mt-1">
                {currentPlan.id === 'free'
                  ? 'Plan gratuito inicial'
                  : `${formatARS(
                      profile?.billingCycle === 'annual'
                        ? currentPlan.annualMonthlyPrice
                        : currentPlan.monthlyPrice,
                    )} ARS / mes`}
              </p>
            </div>
            <Link
              to={`/checkout?plan=${currentPlan.id === 'studio' ? 'studio' : 'pro'}`}
              className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              <span>{currentPlan.id === 'free' ? 'Mejorar a Plan Profesional' : 'Cambiar plan o ciclo'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Micro-Apps creadas</span>
              <p className="text-3xl font-extrabold text-[#0F172A] mt-1">{apps.length}</p>
              <p className="text-xs text-slate-500 mt-1">{currentPlan.maxAppsLabel}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
              <CheckCircle2 className="w-4 h-4" />
              Base de datos Firestore conectada
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Estado de seguridad</span>
              <h2 className="text-xl font-bold text-[#0F172A] mt-1">Protegido (SSL + Cloud)</h2>
              <p className="text-xs text-slate-500 mt-1">Reglas de aislamiento por usuario activas.</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
              <ShieldCheck className="w-4 h-4" />
              Google Cloud Southamerica
            </span>
          </div>
        </div>

        {/* Micro-Apps List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A]">Mis Micro-Apps</h2>
          </div>

          {loadingData ? (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 flex items-center justify-center gap-3 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
              <span>Cargando tu espacio...</span>
            </div>
          ) : apps.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto">
                <CalendarCheck2 className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-base font-bold text-[#0F172A]">Todavía no creaste tu primera Micro-App</h3>
                <p className="text-sm text-slate-600">
                  Creá tu espacio de <strong>Agenda de Turnos + Google Calendar</strong> para empezar a recibir reservas
                  sin responder mensajes.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Crear mi primera Micro-App</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {apps.map((item) => {
                const isActive = item.status === 'active';
                const isBusy = busyAppId === item.id;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0 overflow-hidden border border-black/5"
                            style={{ backgroundColor: item.logoUrl ? '#FFFFFF' : item.theme?.primaryColor || '#2563EB' }}
                          >
                            {item.logoUrl ? (
                              <img src={item.logoUrl} alt={item.name} className="w-full h-full object-cover" />
                            ) : (
                              <CalendarCheck2 className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#0F172A] truncate">{item.name}</h3>
                            <p className="text-xs text-slate-500">{APP_TYPE_LABELS[item.type]}</p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold shrink-0 ${
                            isActive
                              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-[#10B981]' : 'bg-slate-400'}`}
                          />
                          {isActive ? 'Activa' : 'Pausada'}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-semibold text-slate-700 truncate">
                          {window.location.host}/r/{item.slug}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyLink(item.slug)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {copiedSlug === item.slug ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                          <Link
                            to={`/r/${item.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
                            title="Abrir página pública de reservas"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Ver</span>
                          </Link>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/app/${item.id}`}
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Administrar</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          to={`/app/${item.id}?tab=design`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#0F172A] text-xs font-semibold transition-colors"
                        >
                          <Palette className="w-3.5 h-3.5 text-[#2563EB]" />
                          <span>Diseño</span>
                        </Link>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(item)}
                          className="p-2 rounded-lg border border-[#E2E8F0] text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                          title={isActive ? 'Pausar micro-app' : 'Reactivar micro-app'}
                        >
                          {isActive ? <PauseCircle className="w-4 h-4" /> : <PlayCircle className="w-4 h-4 text-[#10B981]" />}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteApp(item)}
                          className="p-2 rounded-lg border border-[#E2E8F0] text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                          title="Eliminar micro-app"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Payment History */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">Historial de suscripción y pagos</h2>
              <p className="text-xs text-slate-500">Registro en Firestore de tus activaciones y comprobantes.</p>
            </div>
            <Link
              to="/checkout"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              <CreditCard className="w-4 h-4" />
              <span>Cambiar plan / pagar membresía</span>
            </Link>
          </div>

          {payments.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Aún no registraste pagos. Estás operando con el plan gratuito <strong>Inicial</strong>.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFC] text-xs uppercase text-slate-500 border-y border-[#E2E8F0]">
                  <tr>
                    <th className="py-3 px-4">Plan</th>
                    <th className="py-3 px-4">Ciclo</th>
                    <th className="py-3 px-4">Importe</th>
                    <th className="py-3 px-4">Medio</th>
                    <th className="py-3 px-4 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="py-3 px-4 font-semibold text-[#0F172A]">Plan {PLANS[pay.plan].name}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {pay.billingCycle === 'annual' ? 'Anual (-20%)' : 'Mensual'}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#0F172A]">
                        {formatARS(pay.amount)} {pay.currency}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {pay.provider === 'mercadopago'
                          ? 'Mercado Pago'
                          : pay.provider.includes('mercadopago')
                            ? 'Mercado Pago (Sandbox)'
                            : 'Tarjeta (Sandbox)'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] text-xs font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                          Aprobado
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Create Micro-App Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Nueva Micro-App</h3>
                <p className="text-xs text-slate-500">Definí el nombre y el enlace público de tu negocio.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reachedAppLimit ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-1">
                  <p className="font-bold">Alcanzaste el límite de tu Plan {currentPlan.name}</p>
                  <p className="text-xs">
                    El plan gratuito permite {currentPlan.maxApps} micro-app activa. Pasate a Profesional para crear
                    micro-apps ilimitadas.
                  </p>
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-slate-700 cursor-pointer"
                  >
                    Cerrar
                  </button>
                  <Link
                    to="/checkout?plan=pro"
                    className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold"
                  >
                    Pasar a Plan Profesional
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {createError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                    {createError}
                  </div>
                )}

                <form onSubmit={handleCreateApp} className="space-y-4">
                  <div>
                    <label htmlFor="appName" className="block text-xs font-bold uppercase text-[#0F172A] mb-1.5">
                      Nombre de tu negocio o servicio
                    </label>
                    <input
                      id="appName"
                      type="text"
                      value={appName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="Ej. Masajes Sofía"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="appSlug" className="block text-xs font-bold uppercase text-[#0F172A] mb-1.5">
                      Tu enlace personalizado
                    </label>
                    <div className="flex items-center h-11 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 focus-within:ring-2 focus-within:ring-[#2563EB]/25 focus-within:border-[#2563EB]">
                      <span className="text-xs font-mono text-slate-500 select-none">{BRAND_DOMAIN}/r/</span>
                      <input
                        id="appSlug"
                        type="text"
                        value={appSlug}
                        onChange={(e) => setAppSlug(sanitizeSlug(e.target.value))}
                        placeholder="masajes-sofia"
                        className="w-full bg-transparent px-1 text-sm font-mono font-semibold text-[#0F172A] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1.5">
                      Tipo de Micro-App
                    </label>
                    <label className="flex items-start gap-3 p-3.5 rounded-xl border-2 border-[#2563EB] bg-blue-50/30 cursor-pointer">
                      <input
                        type="radio"
                        name="appType"
                        checked={appType === 'appointments'}
                        onChange={() => setAppType('appointments')}
                        className="mt-1"
                      />
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">Agenda de Turnos + Google Calendar</p>
                        <p className="text-xs text-slate-600">
                          Reservas online, sincronización automática con Calendar y recordatorio por WhatsApp.
                        </p>
                      </div>
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={creating}
                      className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Crear Micro-App</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      <footer className="border-t border-[#E2E8F0] bg-white py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <span>
            © {new Date().getFullYear()} {BRAND_NAME}
          </span>
          <span>Google Cloud • SSL 256-bit</span>
        </div>
      </footer>
    </div>
  );
}
