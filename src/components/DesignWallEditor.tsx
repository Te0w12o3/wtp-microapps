import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  ImagePlus,
  Loader2,
  Monitor,
  Palette,
  Save,
  Smartphone,
} from 'lucide-react';
import { formatARS } from '../config/plans';
import type { AppointmentService } from '../services/microapps';
import { compressImageFile } from '../utils/imageCompress';
import {
  BUTTON_RADIUS_MAP,
  COVER_GRADIENTS,
  THEME_PRESETS,
  getContrastTextColor,
  hexToRgba,
  type ButtonStyle,
  type CoverGradientId,
  type MicroAppTheme,
} from '../utils/themeColors';
import { BusinessWallHeader } from './BusinessWallHeader';

interface DesignWallEditorProps {
  name: string;
  description: string;
  location: string;
  instagram: string;
  logoUrl: string;
  coverUrl: string;
  theme: MicroAppTheme;
  services: AppointmentService[];
  saving: boolean;
  onChangeName: (v: string) => void;
  onChangeDescription: (v: string) => void;
  onChangeLocation: (v: string) => void;
  onChangeInstagram: (v: string) => void;
  onChangeLogoUrl: (v: string) => void;
  onChangeCoverUrl: (v: string) => void;
  onChangeTheme: (t: MicroAppTheme) => void;
  onSave: () => Promise<void>;
}

export function DesignWallEditor({
  name,
  description,
  location,
  instagram,
  logoUrl,
  coverUrl,
  theme,
  services,
  saving,
  onChangeName,
  onChangeDescription,
  onChangeLocation,
  onChangeInstagram,
  onChangeLogoUrl,
  onChangeCoverUrl,
  onChangeTheme,
  onSave,
}: DesignWallEditorProps) {
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [uploadingSlot, setUploadingSlot] = useState<'logo' | 'cover' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const sampleService = services[0] ?? {
    id: 'preview',
    name: 'Sesión de Masaje Descontracturante',
    durationMin: 60,
    price: 25000,
  };

  const radiusClass = BUTTON_RADIUS_MAP[theme.buttonStyle];
  const primaryText = getContrastTextColor(theme.primaryColor);

  const handleUploadLogo = async (file: File) => {
    setUploadError(null);
    setUploadingSlot('logo');
    try {
      const dataUrl = await compressImageFile(file, {
        targetWidth: 256,
        targetHeight: 256,
        maxBytes: 85_000,
      });
      onChangeLogoUrl(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error al procesar el logo.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleUploadCover = async (file: File) => {
    setUploadError(null);
    setUploadingSlot('cover');
    try {
      const dataUrl = await compressImageFile(file, {
        targetWidth: 1200,
        targetHeight: 420,
        maxBytes: 190_000,
      });
      onChangeCoverUrl(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error al procesar la portada.');
    } finally {
      setUploadingSlot(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT (7 cols): Live Facebook-style Wall Preview */}
      <section className="lg:col-span-7 space-y-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
            </span>
            <span className="text-xs font-semibold text-[#0F172A]">
              Editor visual en vivo — tocá portada o logo para cambiarlos
            </span>
          </div>

          <div className="inline-flex items-center bg-slate-100 border border-[#E2E8F0] rounded-lg p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewMode('desktop')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                previewMode === 'desktop' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-500'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('mobile')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                previewMode === 'mobile' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-500'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Móvil</span>
            </button>
          </div>
        </div>

        {uploadError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {uploadError}
          </div>
        )}

        {/* Live Wall Canvas */}
        <div className="flex justify-center">
          <div
            className={`w-full transition-all duration-300 rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 space-y-5 shadow-sm ${
              previewMode === 'mobile' ? 'max-w-[395px]' : 'max-w-full'
            }`}
            style={{ backgroundColor: theme.backgroundColor }}
          >
            <BusinessWallHeader
              name={name}
              description={description}
              location={location}
              instagram={instagram}
              logoUrl={logoUrl}
              coverUrl={coverUrl}
              theme={theme}
              editable
              uploadingSlot={uploadingSlot}
              onSelectLogoFile={handleUploadLogo}
              onSelectCoverFile={handleUploadCover}
              onRemoveLogo={() => onChangeLogoUrl('')}
              onRemoveCover={() => onChangeCoverUrl('')}
              compact={previewMode === 'mobile'}
            />

            {/* Live Booking Preview Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Vista previa de reserva
                </span>
                <span className="text-[11px] text-slate-400">Así lo ven tus clientes</span>
              </div>

              {/* Selected Service Preview */}
              <div
                className="p-3.5 rounded-xl flex items-center justify-between gap-3 border-2"
                style={{
                  borderColor: theme.primaryColor,
                  backgroundColor: hexToRgba(theme.primaryColor, 0.06),
                }}
              >
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{sampleService.name}</p>
                  <p className="text-xs text-slate-600 inline-flex items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {sampleService.durationMin} min
                    </span>
                    <span>•</span>
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {formatARS(sampleService.price)} ARS
                    </span>
                  </p>
                </div>
                <span
                  className="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0"
                  style={{
                    backgroundColor: hexToRgba(theme.primaryColor, 0.14),
                    color: theme.primaryColor,
                  }}
                >
                  Seleccionado
                </span>
              </div>

              {/* Slots Preview */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {['09:00', '10:30', '15:00', '16:30'].map((slot, i) => {
                  const active = i === 1;
                  return (
                    <div
                      key={slot}
                      className={`py-2 px-3 font-mono text-xs font-semibold text-center border transition-colors ${radiusClass}`}
                      style={
                        active
                          ? {
                              backgroundColor: theme.primaryColor,
                              borderColor: theme.primaryColor,
                              color: primaryText,
                            }
                          : {
                              backgroundColor: '#FFFFFF',
                              borderColor: '#E2E8F0',
                              color: '#0F172A',
                            }
                      }
                    >
                      {slot}
                    </div>
                  );
                })}
              </div>

              {/* Primary CTA Preview */}
              <div
                className={`w-full py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 shadow-xs ${radiusClass}`}
                style={{
                  backgroundColor: theme.primaryColor,
                  color: primaryText,
                }}
              >
                <span>Confirmar turno</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT (5 cols): Controls Panel */}
      <aside className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-xs space-y-6">
        <div className="border-b border-slate-100 pb-4 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Personalizar Muro y Colores</h2>
            <p className="text-xs text-slate-500">Editá tu identidad y guardá para publicarla al instante.</p>
          </div>
        </div>

        {/* Preset Palettes */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold uppercase text-[#0F172A]">Paletas rápidas</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {THEME_PRESETS.map((preset) => {
              const selected =
                theme.primaryColor.toUpperCase() === preset.theme.primaryColor.toUpperCase() &&
                theme.backgroundColor.toUpperCase() === preset.theme.backgroundColor.toUpperCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeTheme(preset.theme)}
                  className={`flex items-center gap-2 p-2 rounded-xl text-left border transition-all cursor-pointer ${
                    selected
                      ? 'border-2 border-[#2563EB] bg-blue-50/40'
                      : 'border-[#E2E8F0] hover:border-slate-300 bg-white'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0 ring-1 ring-black/10"
                    style={{ backgroundColor: preset.theme.primaryColor }}
                  />
                  <span className="text-xs font-semibold text-[#0F172A] truncate">{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Color Pickers */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="primaryColorPicker" className="block text-xs font-bold uppercase text-[#0F172A]">
              Color principal
            </label>
            <div className="flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-2.5 py-1.5 bg-white">
              <input
                id="primaryColorPicker"
                type="color"
                value={theme.primaryColor}
                onChange={(e) => onChangeTheme({ ...theme, primaryColor: e.target.value.toUpperCase() })}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="text-xs font-mono font-semibold text-slate-600">{theme.primaryColor}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bgColorPicker" className="block text-xs font-bold uppercase text-[#0F172A]">
              Color de fondo
            </label>
            <div className="flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-2.5 py-1.5 bg-white">
              <input
                id="bgColorPicker"
                type="color"
                value={theme.backgroundColor}
                onChange={(e) => onChangeTheme({ ...theme, backgroundColor: e.target.value.toUpperCase() })}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="text-xs font-mono font-semibold text-slate-600">{theme.backgroundColor}</span>
            </div>
          </div>
        </div>

        {/* Button Style */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase text-[#0F172A]">Estilo de botones</label>
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl border border-[#E2E8F0]">
            {(
              [
                { id: 'rounded', label: 'Redondeado' },
                { id: 'pill', label: 'Píldora' },
                { id: 'sharp', label: 'Clásico' },
              ] as { id: ButtonStyle; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTheme({ ...theme, buttonStyle: opt.id })}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  theme.buttonStyle === opt.id
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cover Gradient Fallback (when no cover photo uploaded) */}
        {!coverUrl && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase text-[#0F172A]">Fondo de portada (sin foto)</label>
              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                <ImagePlus className="w-3 h-3" />O subí tu foto en el muro
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {(Object.keys(COVER_GRADIENTS) as CoverGradientId[]).map((gid) => {
                const active = theme.coverGradient === gid;
                return (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => onChangeTheme({ ...theme, coverGradient: gid })}
                    title={COVER_GRADIENTS[gid].label}
                    className={`h-8 rounded-lg flex items-center justify-center cursor-pointer transition-transform ${
                      active ? 'ring-2 ring-offset-2 ring-[#2563EB] scale-105' : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{ background: COVER_GRADIENTS[gid].css }}
                  >
                    {active && <Check className="w-4 h-4 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Wall Profile Fields */}
        <div className="space-y-3.5 pt-3 border-t border-slate-100">
          <h3 className="text-xs font-bold uppercase text-[#0F172A]">Información del muro</h3>

          <div>
            <label htmlFor="wallName" className="block text-xs font-medium text-slate-600 mb-1">
              Nombre del negocio
            </label>
            <input
              id="wallName"
              type="text"
              value={name}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Ej. Masajes Sofía"
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label htmlFor="wallBio" className="block text-xs font-medium text-slate-600 mb-1">
              Descripción / Bio
            </label>
            <textarea
              id="wallBio"
              rows={2}
              value={description}
              onChange={(e) => onChangeDescription(e.target.value)}
              placeholder="Sesiones descontracturantes, relajantes y bienestar integral."
              className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="wallLocation" className="block text-xs font-medium text-slate-600 mb-1">
                Ubicación / Zona
              </label>
              <input
                id="wallLocation"
                type="text"
                value={location}
                onChange={(e) => onChangeLocation(e.target.value)}
                placeholder="Ej. Belgrano, CABA"
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="wallInstagram" className="block text-xs font-medium text-slate-600 mb-1">
                Instagram
              </label>
              <input
                id="wallInstagram"
                type="text"
                value={instagram}
                onChange={(e) => onChangeInstagram(e.target.value)}
                placeholder="@masajessofia"
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Guardar y publicar diseño</span>
        </button>
      </aside>
    </div>
  );
}
