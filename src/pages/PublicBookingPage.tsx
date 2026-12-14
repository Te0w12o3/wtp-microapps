import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Banknote, Calendar, Check, CheckCircle2, Clock, Copy, Loader2, MessageCircle } from 'lucide-react';
import { BusinessWallHeader } from '../components/BusinessWallHeader';
import { BRAND_NAME } from '../config/brand';
import { formatARS } from '../config/plans';
import {
  buildGoogleCalendarAddUrl,
  buildWhatsAppUrl,
  createPublicBooking,
  formatDateISO,
  generateAvailableSlots,
  getLocalDayOfWeek,
  getOccupiedRanges,
  getPublicMicroAppBySlug,
  minutesToTime,
  timeToMinutes,
  type BookingRecord,
  type PublicMicroApp,
} from '../services/appointments';
import { calculateDepositAmount, type AppointmentService } from '../services/microapps';
import {
  BUTTON_RADIUS_MAP,
  getContrastTextColor,
  hexToRgba,
  normalizeTheme,
} from '../utils/themeColors';

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function PublicBookingPage() {
  const { slug } = useParams<{ slug: string }>();

  const [app, setApp] = useState<PublicMicroApp | null>(null);
  const [loadingApp, setLoadingApp] = useState(true);

  const [selectedService, setSelectedService] = useState<AppointmentService | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [slotsRefreshKey, setSlotsRefreshKey] = useState(0);
  const [copiedField, setCopiedField] = useState<'alias' | 'cbu' | null>(null);

  const copyTransferValue = (field: 'alias' | 'cbu', value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const upcomingDays = useMemo(() => {
    const list: { iso: string; dayShort: string; dayNum: number; enabled: boolean }[] = [];
    if (!app) return list;

    const base = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const iso = formatDateISO(d);
      const dayKey = getLocalDayOfWeek(iso);
      const isBlocked = app.blockedDates.includes(iso);
      const dayCfg = app.weeklySchedule[dayKey];
      list.push({
        iso,
        dayShort: DAY_NAMES[d.getDay()],
        dayNum: d.getDate(),
        enabled: Boolean(dayCfg?.enabled && !isBlocked),
      });
    }
    return list;
  }, [app]);

  useEffect(() => {
    if (!slug) return;
    setLoadingApp(true);
    getPublicMicroAppBySlug(slug)
      .then((found) => {
        setApp(found);
        if (found && found.services.length > 0) {
          setSelectedService(found.services[0]);
        }
      })
      .finally(() => setLoadingApp(false));
  }, [slug]);

  useEffect(() => {
    if (!selectedDate && upcomingDays.length > 0) {
      const firstOpen = upcomingDays.find((d) => d.enabled);
      if (firstOpen) setSelectedDate(firstOpen.iso);
    }
  }, [upcomingDays, selectedDate]);

  useEffect(() => {
    if (!app || !selectedService || !selectedDate) {
      setAvailableSlots([]);
      return;
    }

    const dayKey = getLocalDayOfWeek(selectedDate);
    const dayCfg = app.weeklySchedule[dayKey];
    if (!dayCfg?.enabled || app.blockedDates.includes(selectedDate)) {
      setAvailableSlots([]);
      return;
    }

    let canceled = false;
    setLoadingSlots(true);
    setSelectedTime('');

    getOccupiedRanges(app.appId, selectedDate, app.calendarConnected)
      .then((occupied) => {
        if (canceled) return;
        const slots = generateAvailableSlots(
          dayCfg,
          selectedService.durationMin,
          app.bufferMinutes,
          occupied,
          selectedDate,
        );
        setAvailableSlots(slots);
        if (slots.length > 0) setSelectedTime(slots[0]);
      })
      .finally(() => {
        if (!canceled) setLoadingSlots(false);
      });

    return () => {
      canceled = true;
    };
  }, [app, selectedService, selectedDate, slotsRefreshKey]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!app || !selectedService || !selectedDate || !selectedTime) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const booking = await createPublicBooking({
        app,
        service: selectedService,
        date: selectedDate,
        startTime: selectedTime,
        clientName,
        clientPhone,
        clientEmail,
        notes,
      });
      setConfirmedBooking(booking);
      setSlotsRefreshKey((k) => k + 1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No pudimos confirmar tu turno.');
      setSlotsRefreshKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingApp) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
        <span className="text-sm font-medium">Cargando agenda...</span>
      </div>
    );
  }

  if (!app || app.status !== 'active') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <h1 className="text-xl font-bold text-[#0F172A]">Agenda no disponible</h1>
        <p className="text-sm text-slate-600 max-w-sm">
          Este enlace no existe o se encuentra temporalmente pausado por el profesional.
        </p>
        <Link to="/" className="text-xs font-semibold text-[#2563EB] hover:underline">
          Ir a {BRAND_NAME}
        </Link>
      </div>
    );
  }

  const theme = normalizeTheme(app.theme);
  const primaryColor = theme.primaryColor;
  const primaryText = getContrastTextColor(primaryColor);
  const radiusClass = BUTTON_RADIUS_MAP[theme.buttonStyle];
  const selectedDepositAmount = selectedService
    ? calculateDepositAmount(selectedService.price, app.depositConfig)
    : 0;
  const requiresDeposit = Boolean(app.depositConfig.enabled && selectedDepositAmount > 0);

  const initials = app.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className="min-h-screen text-[#0F172A] flex flex-col transition-colors"
      style={{ backgroundColor: theme.backgroundColor }}
    >
      {/* Slim Top Bar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <div
            className="w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center overflow-hidden shrink-0"
            style={{ backgroundColor: app.logoUrl ? '#FFFFFF' : primaryColor, color: primaryText }}
          >
            {app.logoUrl ? (
              <img src={app.logoUrl} alt={app.name} className="w-full h-full object-cover" />
            ) : (
              <span>{initials || 'WT'}</span>
            )}
          </div>
          <span className="font-bold text-sm text-[#0F172A] truncate px-2">{app.name}</span>
          <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: primaryColor }} />
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-5 space-y-6">
        {/* Facebook-Page-Style Wall Header */}
        <BusinessWallHeader
          name={app.name}
          description={app.description}
          location={app.location}
          instagram={app.instagram}
          logoUrl={app.logoUrl}
          coverUrl={app.coverUrl}
          theme={theme}
          compact
        />

        {confirmedBooking ? (
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              {confirmedBooking.status === 'pending_deposit' ? (
                <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Banknote className="w-6 h-6" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              )}
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {confirmedBooking.status === 'pending_deposit'
                    ? '¡Turno pre-reservado!'
                    : '¡Turno confirmado!'}
                </h2>
                <p className="text-xs text-slate-500">
                  {confirmedBooking.status === 'pending_deposit'
                    ? 'Tu horario quedó reservado. Transferí la seña para confirmarlo.'
                    : confirmedBooking.clientEmail
                      ? `Enviamos los detalles a ${confirmedBooking.clientEmail}.`
                      : 'Tu reserva quedó registrada con éxito.'}
                </p>
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Servicio</span>
                <span className="font-semibold text-[#0F172A] text-right">{confirmedBooking.serviceName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Fecha y hora</span>
                <span className="font-mono font-semibold text-[#0F172A]">
                  {confirmedBooking.date} • {confirmedBooking.startTime} hs
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Cliente</span>
                <span className="font-semibold text-[#0F172A]">{confirmedBooking.clientName}</span>
              </div>
              {confirmedBooking.clientEmail && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Email</span>
                  <span className="font-medium text-[#0F172A] truncate">{confirmedBooking.clientEmail}</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Valor total</span>
                <span className="font-mono font-semibold text-[#0F172A]">
                  {formatARS(confirmedBooking.price)} ARS
                </span>
              </div>
              {confirmedBooking.depositRequired && (confirmedBooking.depositAmount ?? 0) > 0 && (
                <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
                  <span className="font-bold text-amber-800">Seña a transferir</span>
                  <span className="font-mono font-extrabold text-amber-700">
                    {formatARS(confirmedBooking.depositAmount ?? 0)} ARS
                  </span>
                </div>
              )}
            </div>

            {confirmedBooking.status === 'pending_deposit' && (
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs">
                <p className="font-bold text-amber-950">Datos para transferir la seña</p>
                {app.depositConfig.holderName && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-800">Titular</span>
                    <span className="font-semibold text-amber-950">{app.depositConfig.holderName}</span>
                  </div>
                )}
                {app.depositConfig.alias && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-800">Alias</span>
                    <button
                      type="button"
                      onClick={() => copyTransferValue('alias', app.depositConfig.alias)}
                      className="inline-flex items-center gap-1.5 font-mono font-bold text-amber-950 bg-white px-2.5 py-1 rounded-lg border border-amber-200 hover:bg-amber-100/50 cursor-pointer"
                    >
                      <span>{app.depositConfig.alias}</span>
                      {copiedField === 'alias' ? (
                        <Check className="w-3.5 h-3.5 text-[#10B981]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-amber-700" />
                      )}
                    </button>
                  </div>
                )}
                {app.depositConfig.cbu && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-800">CBU / CVU</span>
                    <button
                      type="button"
                      onClick={() => copyTransferValue('cbu', app.depositConfig.cbu)}
                      className="inline-flex items-center gap-1.5 font-mono font-bold text-amber-950 bg-white px-2.5 py-1 rounded-lg border border-amber-200 hover:bg-amber-100/50 cursor-pointer"
                    >
                      <span className="truncate max-w-[170px]">{app.depositConfig.cbu}</span>
                      {copiedField === 'cbu' ? (
                        <Check className="w-3.5 h-3.5 text-[#10B981]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-amber-700" />
                      )}
                    </button>
                  </div>
                )}
                {app.depositConfig.instructions && (
                  <p className="text-[11px] text-amber-900 pt-1 leading-relaxed">
                    {app.depositConfig.instructions}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              {app.whatsapp && (
                <a
                  href={buildWhatsAppUrl(
                    app.whatsapp,
                    confirmedBooking.status === 'pending_deposit'
                      ? `Hola! Reservé un turno de ${confirmedBooking.serviceName} para el ${confirmedBooking.date} a las ${confirmedBooking.startTime} hs. Mi nombre es ${confirmedBooking.clientName}. Te envío el comprobante de la seña (${formatARS(confirmedBooking.depositAmount ?? 0)} ARS) para confirmarlo.`
                      : `Hola! Reservé un turno de ${confirmedBooking.serviceName} para el ${confirmedBooking.date} a las ${confirmedBooking.startTime} hs. Mi nombre es ${confirmedBooking.clientName}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-3 px-4 bg-[#10B981] hover:bg-[#059669] text-white text-sm font-semibold flex items-center justify-center gap-2 ${radiusClass}`}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {confirmedBooking.status === 'pending_deposit'
                      ? 'Enviar comprobante por WhatsApp'
                      : 'Avisar por WhatsApp'}
                  </span>
                </a>
              )}

              <a
                href={buildGoogleCalendarAddUrl(confirmedBooking, app.name)}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full py-3 px-4 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] text-sm font-semibold flex items-center justify-center gap-2 ${radiusClass}`}
              >
                <Calendar className="w-4 h-4" style={{ color: primaryColor }} />
                <span>Agregar a mi Google Calendar</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setNotes('');
                  setSlotsRefreshKey((k) => k + 1);
                }}
                className="w-full py-2 text-xs font-semibold hover:underline cursor-pointer"
                style={{ color: primaryColor }}
              >
                Reservar otro turno
              </button>
            </div>
          </section>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Services */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#0F172A]">1. Elegí un servicio</h2>
              <div className="space-y-2">
                {app.services.map((srv) => {
                  const active = selectedService?.id === srv.id;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => setSelectedService(srv)}
                      className="w-full text-left rounded-xl p-4 flex items-center justify-between gap-3 transition-all cursor-pointer bg-white shadow-xs"
                      style={
                        active
                          ? {
                              borderWidth: 2,
                              borderColor: primaryColor,
                              backgroundColor: hexToRgba(primaryColor, 0.05),
                            }
                          : { borderWidth: 1, borderColor: '#E2E8F0' }
                      }
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{srv.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {srv.durationMin} min
                          </span>
                          <span>•</span>
                          <span className="font-mono font-semibold text-[#0F172A]">{formatARS(srv.price)} ARS</span>
                        </p>
                      </div>
                      <span
                        className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
                        style={{
                          borderWidth: active ? 2 : 1,
                          borderColor: active ? primaryColor : '#CBD5E1',
                        }}
                      >
                        {active && (
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: primaryColor }} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Date */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A]">2. Elegí el día</h2>
                <span className="text-[11px] text-slate-500">Próximos 14 días</span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {upcomingDays.map((d) => {
                  const active = selectedDate === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      disabled={!d.enabled}
                      onClick={() => setSelectedDate(d.iso)}
                      className={`shrink-0 px-3.5 py-2.5 flex flex-col items-center min-w-[62px] text-xs font-semibold transition-all border ${radiusClass} ${
                        !d.enabled
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                          : 'cursor-pointer shadow-xs'
                      }`}
                      style={
                        d.enabled && active
                          ? { backgroundColor: primaryColor, borderColor: primaryColor, color: primaryText }
                          : d.enabled
                            ? { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#0F172A' }
                            : undefined
                      }
                    >
                      <span className="text-[11px] opacity-80">{d.dayShort}</span>
                      <span className="text-sm font-bold">{d.dayNum}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 3: Time slots */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A]">3. Horarios disponibles</h2>
                <span className="text-[11px] text-slate-500">
                  {selectedService ? `Turnos de ${selectedService.durationMin} min` : 'Hora Argentina'}
                </span>
              </div>
              {loadingSlots ? (
                <div className="p-4 bg-white rounded-xl border border-[#E2E8F0] flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: primaryColor }} />
                  <span>Consultando disponibilidad...</span>
                </div>
              ) : availableSlots.length === 0 ? (
                <div className="p-4 bg-white rounded-xl border border-[#E2E8F0] text-center text-xs text-slate-500">
                  No quedan horarios disponibles para esta fecha. Probá eligiendo otro día.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {availableSlots.map((slot) => {
                    const active = selectedTime === slot;
                    const endLabel = selectedService
                      ? minutesToTime(timeToMinutes(slot) + selectedService.durationMin)
                      : '';
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedTime(slot)}
                        className={`py-2 px-2 font-mono text-center transition-all border cursor-pointer flex flex-col items-center ${radiusClass}`}
                        style={
                          active
                            ? { backgroundColor: primaryColor, borderColor: primaryColor, color: primaryText }
                            : { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#0F172A' }
                        }
                      >
                        <span className="text-xs font-bold">{slot}</span>
                        {endLabel && <span className="text-[10px] opacity-75">a {endLabel}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Step 4: Client info */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#0F172A]">4. Tus datos</h2>
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3.5 shadow-xs">
                <div>
                  <label htmlFor="clientName" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Nombre y apellido
                  </label>
                  <input
                    id="clientName"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ej. Lucía Fernández"
                    className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="clientPhone" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    WhatsApp
                  </label>
                  <input
                    id="clientPhone"
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+54 9 11 1234-5678"
                    className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="clientEmail" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Email (para enviarte la confirmación)
                  </label>
                  <input
                    id="clientEmail"
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Ej. lucia@gmail.com"
                    className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="clientNotes" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Nota opcional
                  </label>
                  <textarea
                    id="clientNotes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Molestia en zona cervical"
                    className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>

                {requiresDeposit && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <Banknote className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Seña requerida: {formatARS(selectedDepositAmount)} ARS</span>
                    </div>
                    <p className="text-[11px] text-amber-900">
                      Al confirmar verás el Alias/CBU para transferir y el botón para enviar el comprobante por WhatsApp.
                    </p>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !selectedTime}
                  className={`w-full py-3 px-4 text-sm font-bold shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer transition-opacity hover:opacity-95 ${radiusClass}`}
                  style={{ backgroundColor: primaryColor, color: primaryText }}
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {requiresDeposit
                      ? `Reservar turno (seña ${formatARS(selectedDepositAmount)})`
                      : 'Confirmar turno'}
                  </span>
                </button>
              </div>
            </section>
          </form>
        )}
      </main>

      <footer className="py-6 text-center text-xs text-slate-500">
        {app.ownerPlan === 'free' ? (
          <Link to="/" className="hover:underline">
            Turnos online con <strong>{BRAND_NAME}</strong>
          </Link>
        ) : (
          <span>Reservas seguras • {app.name}</span>
        )}
      </footer>
    </div>
  );
}
