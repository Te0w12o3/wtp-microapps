import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  List,
  Loader2,
  Mail,
  MessageCircle,
  Plus,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { BufferTimeControl } from '../components/BufferTimeControl';
import { DepositConfigCard } from '../components/DepositConfigCard';
import { DesignWallEditor } from '../components/DesignWallEditor';
import { MonthCalendarGrid } from '../components/MonthCalendarGrid';
import { OwnerNewBookingModal, type OwnerBookingPrefill } from '../components/OwnerNewBookingModal';
import { RescheduleBookingModal } from '../components/RescheduleBookingModal';
import { ScheduleEditor } from '../components/ScheduleEditor';
import { formatARS } from '../config/plans';
import { useAuth } from '../contexts/AuthContext';
import { DEFAULT_THEME, normalizeTheme, type MicroAppTheme } from '../utils/themeColors';
import {
  DEFAULT_DEPOSIT_CONFIG,
  DEFAULT_SERVICES,
  DEFAULT_WEEKLY_SCHEDULE,
  getMicroAppById,
  normalizeDateOverrides,
  normalizeDepositConfig,
  normalizeWeeklySchedule,
  updateMicroAppConfig,
  type AppointmentService,
  type DateScheduleOverrides,
  type DepositConfig,
  type MicroAppItem,
  type WeeklySchedule,
} from '../services/microapps';
import {
  buildWhatsAppUrl,
  cancelBooking,
  confirmBookingDeposit,
  formatDateISO,
  getOwnerBookings,
  rescheduleBooking,
  resolveScheduleForDate,
  type BookingRecord,
} from '../services/appointments';
import { auth } from '../lib/firebase';

type ManageTab = 'agenda' | 'design' | 'services' | 'schedule' | 'integrations';

export function MicroAppManagePage() {
  const { appId } = useParams<{ appId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile } = useAuth();

  const initialTab = (searchParams.get('tab') as ManageTab) || 'agenda';
  const [activeTab, setActiveTab] = useState<ManageTab>(initialTab);

  const [app, setApp] = useState<MicroAppItem | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Editable config state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notificationEmail, setNotificationEmail] = useState('');
  const [location, setLocation] = useState('');
  const [instagram, setInstagram] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [theme, setTheme] = useState<MicroAppTheme>(DEFAULT_THEME);
  const [bufferMinutes, setBufferMinutes] = useState(15);
  const [depositConfig, setDepositConfig] = useState<DepositConfig>(DEFAULT_DEPOSIT_CONFIG);
  const [services, setServices] = useState<AppointmentService[]>(DEFAULT_SERVICES);
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule>(DEFAULT_WEEKLY_SCHEDULE);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [dateOverrides, setDateOverrides] = useState<DateScheduleOverrides>({});
  const [newBlockedDate, setNewBlockedDate] = useState('');

  // Agenda filters & monthly calendar
  const [agendaView, setAgendaView] = useState<'list' | 'calendar'>('list');
  const [agendaCalYear, setAgendaCalYear] = useState(() => new Date().getFullYear());
  const [agendaCalMonth, setAgendaCalMonth] = useState(() => new Date().getMonth());
  const [agendaSelectedDate, setAgendaSelectedDate] = useState(() => formatDateISO(new Date()));
  const [bookingFilter, setBookingFilter] = useState<'upcoming' | 'pending_deposit' | 'all' | 'canceled'>('upcoming');
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingRecord | null>(null);
  const [rescheduling, setRescheduling] = useState(false);
  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [newBookingPrefill, setNewBookingPrefill] = useState<OwnerBookingPrefill | undefined>(undefined);

  // Service modal
  const [srvModalOpen, setSrvModalOpen] = useState(false);
  const [editingSrvId, setEditingSrvId] = useState<string | null>(null);
  const [srvName, setSrvName] = useState('');
  const [srvDuration, setSrvDuration] = useState(60);
  const [srvPrice, setSrvPrice] = useState(25000);

  // Google Calendar connect
  const [connectingCal, setConnectingCal] = useState(false);
  const [calNotice, setCalNotice] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = useCallback(async () => {
    if (!appId || !user) return;
    setLoading(true);
    try {
      const [foundApp, ownerBookings] = await Promise.all([
        getMicroAppById(appId),
        getOwnerBookings(user.uid, appId),
      ]);
      if (foundApp && foundApp.ownerId === user.uid) {
        setApp(foundApp);
        setName(foundApp.name);
        setDescription(foundApp.description ?? '');
        setWhatsapp(foundApp.whatsapp ?? '');
        setNotificationEmail(foundApp.notificationEmail ?? '');
        setLocation(foundApp.location ?? '');
        setInstagram(foundApp.instagram ?? '');
        setLogoUrl(foundApp.logoUrl ?? '');
        setCoverUrl(foundApp.coverUrl ?? '');
        setTheme(normalizeTheme(foundApp.theme));
        setBufferMinutes(foundApp.bufferMinutes ?? 15);
        setDepositConfig(normalizeDepositConfig(foundApp.depositConfig));
        setServices(foundApp.services ?? DEFAULT_SERVICES);
        setWeeklySchedule(normalizeWeeklySchedule(foundApp.weeklySchedule));
        setBlockedDates(foundApp.blockedDates ?? []);
        setDateOverrides(normalizeDateOverrides(foundApp.dateOverrides));
        setBookings(ownerBookings);
      }
    } finally {
      setLoading(false);
    }
  }, [appId, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const calParam = searchParams.get('calendar');
    if (calParam === 'connected') {
      showToast('Google Calendar conectado correctamente');
      setSearchParams({ tab: 'integrations' });
    }
  }, [searchParams, setSearchParams]);

  const persistConfig = async (
    nextServices = services,
    nextSchedule = weeklySchedule,
    nextBlocked = blockedDates,
    nextBuffer = bufferMinutes,
    nextOverrides = dateOverrides,
  ) => {
    if (!app || !profile) return;
    setSaving(true);
    try {
      await updateMicroAppConfig(app.id, app.slug, profile.plan, {
        name,
        description,
        whatsapp,
        notificationEmail,
        location,
        instagram,
        logoUrl,
        coverUrl,
        theme,
        bufferMinutes: nextBuffer,
        depositConfig,
        services: nextServices,
        weeklySchedule: nextSchedule,
        blockedDates: nextBlocked,
        dateOverrides: nextOverrides,
        status: app.status,
      });
      setApp((prev) =>
        prev
          ? {
              ...prev,
              name,
              description,
              whatsapp,
              notificationEmail,
              location,
              instagram,
              logoUrl,
              coverUrl,
              theme,
              depositConfig,
              dateOverrides: nextOverrides,
            }
          : prev,
      );
      showToast('Cambios guardados y publicados');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar cambios');
    } finally {
      setSaving(false);
    }
  };

  const openNewServiceModal = () => {
    setEditingSrvId(null);
    setSrvName('');
    setSrvDuration(60);
    setSrvPrice(25000);
    setSrvModalOpen(true);
  };

  const openEditServiceModal = (s: AppointmentService) => {
    setEditingSrvId(s.id);
    setSrvName(s.name);
    setSrvDuration(s.durationMin);
    setSrvPrice(s.price);
    setSrvModalOpen(true);
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    const clean = srvName.trim();
    if (clean.length < 2) return;

    let updated: AppointmentService[];
    if (editingSrvId) {
      updated = services.map((s) =>
        s.id === editingSrvId
          ? { ...s, name: clean, durationMin: Math.max(5, srvDuration), price: Math.max(0, srvPrice) }
          : s,
      );
    } else {
      updated = [
        ...services,
        {
          id: `srv-${Date.now()}`,
          name: clean,
          durationMin: Math.max(5, srvDuration),
          price: Math.max(0, srvPrice),
        },
      ];
    }
    setServices(updated);
    setSrvModalOpen(false);
    await persistConfig(updated, weeklySchedule, blockedDates, bufferMinutes);
  };

  const handleDeleteService = async (id: string) => {
    if (services.length <= 1) {
      showToast('Debés mantener al menos 1 servicio activo.');
      return;
    }
    const updated = services.filter((s) => s.id !== id);
    setServices(updated);
    await persistConfig(updated, weeklySchedule, blockedDates, bufferMinutes);
  };

  const handleAddBlockedDate = async () => {
    if (!newBlockedDate || blockedDates.includes(newBlockedDate)) return;
    const updated = [...blockedDates, newBlockedDate].sort();
    setBlockedDates(updated);
    setNewBlockedDate('');
    await persistConfig(services, weeklySchedule, updated, bufferMinutes);
  };

  const handleRemoveBlockedDate = async (d: string) => {
    const updated = blockedDates.filter((x) => x !== d);
    setBlockedDates(updated);
    await persistConfig(services, weeklySchedule, updated, bufferMinutes);
  };

  const handleConfirmDeposit = async (b: BookingRecord) => {
    setConfirmingId(b.id);
    try {
      await confirmBookingDeposit(b);
      setBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: 'confirmed' } : x)));
      showToast('Seña confirmada y cliente notificado');
    } catch {
      showToast('No pudimos confirmar la seña. Intentá de nuevo.');
    } finally {
      setConfirmingId(null);
    }
  };

  const handleRescheduleSubmit = async (payload: {
    newDate: string;
    newStartTime: string;
    reason: string;
  }) => {
    if (!rescheduleTarget || !app) return;
    setRescheduling(true);
    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const { updated, emailSent } = await rescheduleBooking({
        booking: rescheduleTarget,
        newDate: payload.newDate,
        newStartTime: payload.newStartTime,
        reason: payload.reason,
        idToken,
        calendarConnected: Boolean(app.calendarConnected),
      });
      setBookings((prev) =>
        prev
          .map((x) => (x.id === updated.id ? updated : x))
          .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
      );
      setRescheduleTarget(null);
      showToast(
        emailSent
          ? 'Turno reprogramado y aviso enviado por email'
          : 'Turno reprogramado (podés reforzar el aviso por WhatsApp)',
      );
    } finally {
      setRescheduling(false);
    }
  };

  const handleCancelBooking = async (b: BookingRecord) => {
    if (!window.confirm(`¿Cancelar el turno de ${b.clientName} (${b.date} ${b.startTime})?`)) return;
    setCancelingId(b.id);
    try {
      await cancelBooking(b);
      setBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: 'canceled' } : x)));
      showToast('Turno cancelado y horario liberado');
    } finally {
      setCancelingId(null);
    }
  };

  const handleConnectGoogleCalendar = async () => {
    if (!app || !auth.currentUser) return;
    setCalNotice(null);
    setConnectingCal(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(`/api/calendar/auth-url?appId=${encodeURIComponent(app.id)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 404 || res.status === 503) {
        setCalNotice(
          'Para conectar Google Calendar 24/7 necesitás desplegar en Vercel y configurar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET (ver docs/DEPLOY_VERCEL.md). Mientras tanto, la agenda ya funciona y genera links directos a Google Calendar.',
        );
        return;
      }
      if (!res.ok) {
        setCalNotice('No pudimos generar el enlace de autorización con Google.');
        return;
      }
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch {
      setCalNotice(
        'API de Google Calendar disponible al correr en Vercel con las credenciales OAuth configuradas (docs/DEPLOY_VERCEL.md).',
      );
    } finally {
      setConnectingCal(false);
    }
  };

  const copyPublicUrl = () => {
    if (!app) return;
    navigator.clipboard.writeText(`${window.location.origin}/r/${app.slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
        <span className="text-sm font-medium">Cargando micro-app...</span>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-4 p-4">
        <p className="text-base font-bold text-[#0F172A]">No encontramos esa Micro-App.</p>
        <Link to="/dashboard" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-semibold">
          Volver al panel
        </Link>
      </div>
    );
  }

  const todayISO = formatDateISO(new Date());
  const next7 = new Date();
  next7.setDate(next7.getDate() + 7);
  const next7ISO = formatDateISO(next7);

  const activeBookings = bookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'pending_deposit',
  );
  const pendingDepositCount = bookings.filter((b) => b.status === 'pending_deposit').length;
  const todayCount = activeBookings.filter((b) => b.date === todayISO).length;
  const next7Count = activeBookings.filter((b) => b.date >= todayISO && b.date <= next7ISO).length;
  const estimatedRevenue = activeBookings
    .filter((b) => b.date >= todayISO)
    .reduce((acc, b) => acc + (b.price || 0), 0);

  const openNewBooking = (prefill?: OwnerBookingPrefill) => {
    setNewBookingPrefill(prefill);
    setNewBookingOpen(true);
  };

  const handleOwnerBookingCreated = (created: BookingRecord) => {
    setBookings((prev) =>
      [...prev, created].sort(
        (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
      ),
    );
    showToast('Turno agendado y guardado en tu Agenda');
  };

  const bookingsByDate = useMemo(() => {
    const map: Record<string, BookingRecord[]> = {};
    for (const b of bookings) {
      if (b.status === 'canceled') continue;
      if (!map[b.date]) map[b.date] = [];
      map[b.date].push(b);
    }
    return map;
  }, [bookings]);

  const visibleBookings = bookings.filter((b) => {
    if (bookingFilter === 'upcoming') {
      return (b.status === 'confirmed' || b.status === 'pending_deposit') && b.date >= todayISO;
    }
    if (bookingFilter === 'pending_deposit') return b.status === 'pending_deposit';
    if (bookingFilter === 'canceled') return b.status === 'canceled';
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo to="/dashboard" />
            <span className="hidden sm:inline-block h-5 w-px bg-slate-200" />
            <nav className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 truncate">
              <Link to="/dashboard" className="hover:text-[#0F172A] inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Mis Micro-Apps</span>
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#0F172A] truncate">{app.name}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={copyPublicUrl}
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-mono text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <span>/r/{app.slug}</span>
              {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            <Link
              to={`/r/${app.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-xs"
            >
              <span>Abrir vista pública</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="border-t border-slate-100 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 overflow-x-auto">
            {(
              [
                { id: 'agenda', label: 'Agenda de Turnos' },
                { id: 'design', label: 'Diseño y Muro' },
                { id: 'services', label: 'Servicios' },
                { id: 'schedule', label: 'Horarios' },
                { id: 'integrations', label: 'Integraciones' },
              ] as { id: ManageTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 text-sm whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-[#2563EB] text-[#2563EB] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-[#0F172A] font-medium'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* TAB 1: AGENDA */}
        {activeTab === 'agenda' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">Agenda de Turnos</h1>
                <p className="text-sm text-slate-600 mt-1">
                  Administrá reservas, agendá la próxima sesión al terminar y enviá confirmaciones por mail y WhatsApp.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 self-start">
                <button
                  type="button"
                  onClick={() => openNewBooking({ date: agendaSelectedDate })}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Nuevo turno</span>
                </button>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                    app.status === 'active'
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${app.status === 'active' ? 'bg-[#10B981]' : 'bg-slate-400'}`} />
                  {app.status === 'active' ? 'Micro-App Activa' : 'Micro-App Pausada'}
                </span>
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                <p className="text-xs font-semibold text-slate-500">Turnos hoy</p>
                <p className="text-3xl font-extrabold text-[#0F172A] mt-2">{todayCount}</p>
              </div>
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                <p className="text-xs font-semibold text-slate-500">Próximos 7 días</p>
                <p className="text-3xl font-extrabold text-[#0F172A] mt-2">{next7Count}</p>
              </div>
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                <p className="text-xs font-semibold text-slate-500">Ingresos próximos</p>
                <p className="text-2xl font-extrabold text-[#0F172A] mt-2">{formatARS(estimatedRevenue)} ARS</p>
              </div>
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                <p className="text-xs font-semibold text-slate-500">Google Calendar</p>
                <div className="mt-2.5">
                  {app.calendarConnected ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-semibold">
                      <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                      Sincronizado
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('integrations')}
                      className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Conectar ahora →
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Agenda View Switcher + Filter Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 rounded-xl bg-white border border-[#E2E8F0] self-start shadow-xs">
                <button
                  type="button"
                  onClick={() => setAgendaView('list')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    agendaView === 'list' ? 'bg-[#2563EB] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Lista</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAgendaView('calendar')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    agendaView === 'calendar' ? 'bg-[#2563EB] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Calendario mensual</span>
                </button>
              </div>

              {agendaView === 'list' && (
                <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-white border border-[#E2E8F0] self-start">
                  {(
                    [
                      { id: 'upcoming', label: 'Próximos' },
                      { id: 'pending_deposit', label: 'Pendientes de seña' },
                      { id: 'all', label: 'Todos' },
                      { id: 'canceled', label: 'Cancelados' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBookingFilter(f.id)}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        bookingFilter === f.id ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      <span>{f.label}</span>
                      {f.id === 'pending_deposit' && pendingDepositCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                          {pendingDepositCount}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {agendaView === 'calendar' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#0F172A]">Calendario de reservas</h2>
                      <p className="text-xs text-slate-500">
                        Navegá mes a mes a largo plazo y tocá cualquier fecha para ver o agendar turnos.
                      </p>
                    </div>
                  </div>
                  <MonthCalendarGrid
                    year={agendaCalYear}
                    month={agendaCalMonth}
                    selectedDate={agendaSelectedDate}
                    todayISO={todayISO}
                    onPrevMonth={() => {
                      if (agendaCalMonth === 0) {
                        setAgendaCalYear((y) => y - 1);
                        setAgendaCalMonth(11);
                      } else {
                        setAgendaCalMonth((m) => m - 1);
                      }
                    }}
                    onNextMonth={() => {
                      if (agendaCalMonth === 11) {
                        setAgendaCalYear((y) => y + 1);
                        setAgendaCalMonth(0);
                      } else {
                        setAgendaCalMonth((m) => m + 1);
                      }
                    }}
                    onGoToday={() => {
                      const d = new Date();
                      setAgendaCalYear(d.getFullYear());
                      setAgendaCalMonth(d.getMonth());
                      setAgendaSelectedDate(todayISO);
                    }}
                    onSelectDate={setAgendaSelectedDate}
                    getDayTone={(iso) => {
                      const dayList = bookingsByDate[iso] || [];
                      if (dayList.length > 0) return 'busy';
                      const res = resolveScheduleForDate(iso, weeklySchedule, blockedDates, dateOverrides);
                      if (!res.schedule.enabled) return 'closed';
                      if (res.source === 'override') return 'override';
                      return 'default';
                    }}
                    renderDayMeta={(iso) => {
                      const dayList = bookingsByDate[iso] || [];
                      if (dayList.length === 0) return null;
                      const hasPending = dayList.some((x) => x.status === 'pending_deposit');
                      const isSel = iso === agendaSelectedDate;
                      return (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full truncate ${
                            isSel
                              ? 'bg-white/20 text-white'
                              : hasPending
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-[#10B981]/15 text-[#065F46]'
                          }`}
                        >
                          {dayList.length} {dayList.length === 1 ? 'turno' : 'turnos'}
                        </span>
                      );
                    }}
                  />
                </div>

                {/* Selected Day Bookings Sidebar */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                        Turnos del día
                      </span>
                      <h3 className="text-lg font-bold text-[#0F172A] font-mono mt-0.5">{agendaSelectedDate}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => openNewBooking({ date: agendaSelectedDate })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agendar aquí</span>
                    </button>
                  </div>

                  {(bookingsByDate[agendaSelectedDate] || []).length === 0 ? (
                    <div className="p-6 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center space-y-2">
                      <p className="text-xs font-semibold text-[#0F172A]">Sin turnos agendados este día</p>
                      <p className="text-[11px] text-slate-500">
                        Tocá <strong>Agendar aquí</strong> para cargar un turno manual o programar una próxima sesión.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(bookingsByDate[agendaSelectedDate] || []).map((b) => (
                        <div
                          key={b.id}
                          className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-mono font-bold text-[#2563EB]">
                                {b.startTime} - {b.endTime} hs
                              </p>
                              <p className="text-sm font-bold text-[#0F172A]">{b.clientName}</p>
                              <p className="text-xs text-slate-500">
                                {b.serviceName} · {formatARS(b.price)} ARS
                              </p>
                            </div>
                            {b.status === 'pending_deposit' ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold shrink-0">
                                Pend. seña
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10px] font-bold shrink-0">
                                Confirmado
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => openNewBooking({ fromBooking: b })}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-[11px] font-bold cursor-pointer"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" />
                              <span>Próxima sesión</span>
                            </button>
                            {b.status === 'pending_deposit' && (
                              <button
                                type="button"
                                disabled={confirmingId === b.id}
                                onClick={() => handleConfirmDeposit(b)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Confirmar seña</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setRescheduleTarget(b)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-semibold text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                            >
                              <CalendarClock className="w-3.5 h-3.5" />
                              <span>Mover</span>
                            </button>
                            <a
                              href={buildWhatsAppUrl(
                                b.clientPhone,
                                `Hola ${b.clientName}! Te confirmamos tu turno en ${app.name} de ${b.serviceName} para el ${b.date} a las ${b.startTime} hs. ¡Te esperamos!`,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-[11px] font-semibold"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                            <button
                              type="button"
                              disabled={cancelingId === b.id}
                              onClick={() => handleCancelBooking(b)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
            /* Table */
            <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs">
              {visibleBookings.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <CalendarCheck2 className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-[#0F172A]">No hay turnos en esta vista</p>
                  <p className="text-xs text-slate-500">
                    Compartí tu enlace <code>/r/{app.slug}</code> para recibir tus primeras reservas.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-3.5 px-5">Fecha y Hora</th>
                        <th className="py-3.5 px-5">Cliente</th>
                        <th className="py-3.5 px-5">Servicio</th>
                        <th className="py-3.5 px-5">Estado</th>
                        <th className="py-3.5 px-5 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/70">
                          <td className="py-4 px-5 whitespace-nowrap">
                            <p className="font-semibold text-[#0F172A]">{b.date}</p>
                            <p className="text-xs font-mono text-slate-500">
                              {b.startTime} - {b.endTime} hs
                            </p>
                          </td>
                          <td className="py-4 px-5">
                            <p className="font-semibold text-[#0F172A]">{b.clientName}</p>
                            <p className="text-xs text-slate-500">{b.clientPhone}</p>
                            {b.clientEmail && <p className="text-[11px] text-slate-400">{b.clientEmail}</p>}
                            {b.notes && <p className="text-[11px] text-slate-400 mt-0.5">{b.notes}</p>}
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <p className="font-medium text-[#0F172A]">{b.serviceName}</p>
                            <p className="text-xs text-slate-500">{formatARS(b.price)} ARS</p>
                            {b.depositRequired && (b.depositAmount ?? 0) > 0 && (
                              <p className="text-[11px] font-semibold text-amber-700 mt-0.5">
                                Seña: {formatARS(b.depositAmount ?? 0)} ARS
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            {b.status === 'confirmed' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-semibold">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                                Confirmado
                              </span>
                            ) : b.status === 'pending_deposit' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                Pendiente de seña
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                                Cancelado
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-2">
                              {b.status === 'pending_deposit' && (
                                <button
                                  type="button"
                                  disabled={confirmingId === b.id}
                                  onClick={() => handleConfirmDeposit(b)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  {confirmingId === b.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>Confirmar seña</span>
                                </button>
                              )}
                              {b.status !== 'canceled' && (
                                <button
                                  type="button"
                                  onClick={() => openNewBooking({ fromBooking: b })}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-xs font-semibold cursor-pointer"
                                  title="Agendar próximo turno para este cliente"
                                >
                                  <CalendarPlus className="w-3.5 h-3.5" />
                                  <span>Próxima sesión</span>
                                </button>
                              )}
                              {b.status !== 'canceled' && (
                                <button
                                  type="button"
                                  onClick={() => setRescheduleTarget(b)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                                >
                                  <CalendarClock className="w-3.5 h-3.5" />
                                  <span>Reprogramar</span>
                                </button>
                              )}
                              <a
                                href={buildWhatsAppUrl(
                                  b.clientPhone,
                                  b.status === 'pending_deposit'
                                    ? `Hola ${b.clientName}, te escribimos de ${app.name} por tu turno de ${b.serviceName} (${b.date} ${b.startTime} hs). Quedamos atentos al comprobante de seña (${formatARS(b.depositAmount ?? 0)} ARS) para confirmarlo.`
                                    : `Hola ${b.clientName}! Te confirmamos tu turno en ${app.name} de ${b.serviceName} para el ${b.date} a las ${b.startTime} hs. ¡Te esperamos!`,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                              {b.status !== 'canceled' && (
                                <button
                                  type="button"
                                  disabled={cancelingId === b.id}
                                  onClick={() => handleCancelBooking(b)}
                                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                                >
                                  Cancelar
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            )}
          </div>
        )}

        {/* TAB: DESIGN & WALL EDITOR */}
        {activeTab === 'design' && (
          <DesignWallEditor
            name={name}
            description={description}
            location={location}
            instagram={instagram}
            logoUrl={logoUrl}
            coverUrl={coverUrl}
            theme={theme}
            services={services}
            saving={saving}
            onChangeName={setName}
            onChangeDescription={setDescription}
            onChangeLocation={setLocation}
            onChangeInstagram={setInstagram}
            onChangeLogoUrl={setLogoUrl}
            onChangeCoverUrl={setCoverUrl}
            onChangeTheme={setTheme}
            onSave={() => persistConfig()}
          />
        )}

        {/* TAB 2: SERVICES */}
        {activeTab === 'services' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">Servicios y duración</h1>
                <p className="text-sm text-slate-600 mt-1">
                  Configurá los tratamientos o sesiones que tus clientes pueden reservar online.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewServiceModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-xs cursor-pointer self-start"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar servicio</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-3">
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-base font-bold text-[#0F172A]">{srv.name}</h2>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-semibold">
                          Activo
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1.5">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {srv.durationMin} min
                        </span>
                        <span>•</span>
                        <span className="font-mono font-semibold text-[#0F172A]">{formatARS(srv.price)} ARS</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => openEditServiceModal(srv)}
                        className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(srv.id)}
                        className="p-2 rounded-lg border border-[#E2E8F0] text-slate-500 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                        title="Eliminar servicio"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <aside className="lg:col-span-4">
                <BufferTimeControl
                  bufferMinutes={bufferMinutes}
                  sampleDurationMin={services[0]?.durationMin ?? 60}
                  sampleServiceName={services[0]?.name}
                  saving={saving}
                  onChangeBufferMinutes={setBufferMinutes}
                  onSave={() => persistConfig()}
                />
              </aside>
            </div>
          </div>
        )}

        {/* TAB 3: SCHEDULE */}
        {activeTab === 'schedule' && (
          <ScheduleEditor
            weeklySchedule={weeklySchedule}
            blockedDates={blockedDates}
            dateOverrides={dateOverrides}
            newBlockedDate={newBlockedDate}
            todayISO={todayISO}
            bufferMinutes={bufferMinutes}
            sampleDurationMin={services[0]?.durationMin ?? 60}
            sampleServiceName={services[0]?.name}
            saving={saving}
            onChangeSchedule={setWeeklySchedule}
            onChangeDateOverrides={setDateOverrides}
            onChangeBufferMinutes={setBufferMinutes}
            onChangeNewBlockedDate={setNewBlockedDate}
            onAddBlockedDate={handleAddBlockedDate}
            onRemoveBlockedDate={handleRemoveBlockedDate}
            onSave={() => persistConfig()}
          />
        )}

        {/* TAB 4: INTEGRATIONS & PROFILE */}
        {activeTab === 'integrations' && (
          <div className="space-y-6">
            <DepositConfigCard
              depositConfig={depositConfig}
              sampleServiceName={services[0]?.name}
              sampleServicePrice={services[0]?.price ?? 25000}
              saving={saving}
              onChange={setDepositConfig}
              onSave={() => persistConfig()}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-xs">
                <div className="flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-[#2563EB]" />
                  <h2 className="text-lg font-bold text-[#0F172A]">Perfil, WhatsApp y Emails</h2>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">Nombre del negocio</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">Descripción corta</label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Ej. Sesiones descontracturantes y relajantes en Belgrano"
                      className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                      Tu WhatsApp (con código país, ej. 54911...)
                    </label>
                    <input
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="5491155554444"
                      className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm font-mono"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Habilita el botón de WhatsApp directo al reservar (y para enviar el comprobante si activás seña).
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">
                      Email para recibir avisos de turnos
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={notificationEmail}
                        onChange={(e) => setNotificationEmail(e.target.value)}
                        placeholder={user?.email || 'tuemail@gmail.com'}
                        className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E2E8F0] text-sm"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Al reservar, enviamos confirmación automática por email al cliente y un aviso a esta casilla
                      (si lo dejás vacío usamos <strong>{user?.email}</strong>).
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistConfig()}
                  className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Guardar perfil</span>
                </button>
              </div>

              <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-[#0F172A]">Google Calendar</h2>
                      <p className="text-xs text-slate-500">
                        Sincronización automática 24/7 (lee horarios ocupados y agenda turnos nuevos).
                      </p>
                    </div>
                  </div>
                  {app.calendarConnected && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-semibold shrink-0">
                      Conectado
                    </span>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-slate-600 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
                    <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                    <span>Permiso oficial OAuth seguro</span>
                  </div>
                  <p>
                    Tus tokens se guardan cifrados del lado del servidor y nunca se exponen en el navegador de tus
                    clientes.
                  </p>
                </div>

                {calNotice && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    {calNotice}
                  </div>
                )}

                <button
                  type="button"
                  disabled={connectingCal}
                  onClick={handleConnectGoogleCalendar}
                  className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {connectingCal && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{app.calendarConnected ? 'Reconectar Google Calendar' : 'Conectar Google Calendar'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Owner New Booking / Next Session Modal */}
      {newBookingOpen && (
        <OwnerNewBookingModal
          appId={app.id}
          appName={name || app.name}
          slug={app.slug}
          ownerId={app.ownerId}
          services={services}
          weeklySchedule={weeklySchedule}
          blockedDates={blockedDates}
          dateOverrides={dateOverrides}
          bufferMinutes={bufferMinutes}
          depositConfig={depositConfig}
          calendarConnected={Boolean(app.calendarConnected)}
          existingBookings={bookings}
          todayISO={todayISO}
          prefill={newBookingPrefill}
          onClose={() => setNewBookingOpen(false)}
          onCreated={handleOwnerBookingCreated}
        />
      )}

      {/* Reschedule Booking Modal */}
      {rescheduleTarget && (
        <RescheduleBookingModal
          booking={rescheduleTarget}
          weeklySchedule={weeklySchedule}
          blockedDates={blockedDates}
          dateOverrides={dateOverrides}
          bufferMinutes={bufferMinutes}
          calendarConnected={Boolean(app.calendarConnected)}
          saving={rescheduling}
          onClose={() => setRescheduleTarget(null)}
          onConfirm={handleRescheduleSubmit}
        />
      )}

      {/* Service Modal */}
      {srvModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0F172A]">
                {editingSrvId ? 'Editar servicio' : 'Nuevo servicio'}
              </h3>
              <button
                type="button"
                onClick={() => setSrvModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">Nombre del servicio</label>
                <input
                  type="text"
                  value={srvName}
                  onChange={(e) => setSrvName(e.target.value)}
                  placeholder="Ej. Masaje Descontracturante"
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">Duración (min)</label>
                  <input
                    type="number"
                    min={5}
                    max={480}
                    step={5}
                    value={srvDuration}
                    onChange={(e) => setSrvDuration(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0F172A] mb-1">Precio (ARS)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={srvPrice}
                    onChange={(e) => setSrvPrice(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSrvModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
