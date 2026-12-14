import { useRef, type ChangeEvent } from 'react';
import { Camera, CheckCircle2, Instagram, Loader2, MapPin, Trash2 } from 'lucide-react';
import {
  COVER_GRADIENTS,
  getContrastTextColor,
  normalizeTheme,
  type MicroAppTheme,
} from '../utils/themeColors';

interface BusinessWallHeaderProps {
  name: string;
  description?: string;
  location?: string;
  instagram?: string;
  logoUrl?: string;
  coverUrl?: string;
  theme?: MicroAppTheme;
  editable?: boolean;
  uploadingSlot?: 'logo' | 'cover' | null;
  onSelectLogoFile?: (file: File) => void;
  onSelectCoverFile?: (file: File) => void;
  onRemoveLogo?: () => void;
  onRemoveCover?: () => void;
  compact?: boolean;
}

export function BusinessWallHeader({
  name,
  description,
  location,
  instagram,
  logoUrl,
  coverUrl,
  theme,
  editable = false,
  uploadingSlot = null,
  onSelectLogoFile,
  onSelectCoverFile,
  onRemoveLogo,
  onRemoveCover,
  compact = false,
}: BusinessWallHeaderProps) {
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const safeTheme = normalizeTheme(theme);
  const primaryTextColor = getContrastTextColor(safeTheme.primaryColor);
  const gradientCss = COVER_GRADIENTS[safeTheme.coverGradient]?.css ?? COVER_GRADIENTS.ocean.css;

  const initials = (name || 'WT')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  const handleFile = (e: ChangeEvent<HTMLInputElement>, handler?: (f: File) => void) => {
    const file = e.target.files?.[0];
    if (file && handler) handler(file);
    e.target.value = '';
  };

  const cleanIg = instagram?.trim().replace(/^@/, '') ?? '';

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs">
      {/* Cover Photo Banner */}
      <div
        className={`relative w-full overflow-hidden ${compact ? 'h-36' : 'h-40 sm:h-48'}`}
        style={{ background: coverUrl ? undefined : gradientCss }}
      >
        {coverUrl ? (
          <img src={coverUrl} alt={`Portada de ${name}`} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full relative">
            <div
              className="absolute inset-0 opacity-15"
              style={{
                backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
                backgroundSize: '18px 18px',
              }}
            />
          </div>
        )}

        {editable && (
          <>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e, onSelectCoverFile)}
            />
            <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
              {coverUrl && onRemoveCover && (
                <button
                  type="button"
                  onClick={onRemoveCover}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-900/90 backdrop-blur-xs text-white text-xs font-semibold transition-colors cursor-pointer"
                  title="Quitar foto de portada"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Quitar</span>
                </button>
              )}
              <button
                type="button"
                disabled={uploadingSlot === 'cover'}
                onClick={() => coverInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-900/90 backdrop-blur-xs text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {uploadingSlot === 'cover' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <span>{coverUrl ? 'Cambiar portada' : 'Subir portada'}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Overlapping Logo + Wall Info */}
      <div className={`${compact ? 'px-4 pb-4' : 'px-5 sm:px-6 pb-5'} relative flow-root`}>
        <div className="flex items-end justify-between gap-3 -mt-10 sm:-mt-12 mb-3 pointer-events-none">
          <div className="relative z-10 pointer-events-auto">
            <div
              className={`${
                compact ? 'w-18 h-18 text-lg' : 'w-20 h-20 sm:w-24 sm:h-24 text-2xl'
              } rounded-full ring-4 ring-white shadow-md overflow-hidden flex items-center justify-center font-extrabold select-none`}
              style={{
                backgroundColor: logoUrl ? '#FFFFFF' : safeTheme.primaryColor,
                color: primaryTextColor,
              }}
            >
              {logoUrl ? (
                <img src={logoUrl} alt={`Logo de ${name}`} className="w-full h-full object-cover" />
              ) : (
                <span>{initials || 'WT'}</span>
              )}
            </div>

            {editable && (
              <>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFile(e, onSelectLogoFile)}
                />
                <button
                  type="button"
                  disabled={uploadingSlot === 'logo'}
                  onClick={() => logoInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white border border-[#E2E8F0] text-[#0F172A] hover:text-[#2563EB] shadow-md flex items-center justify-center cursor-pointer disabled:opacity-60"
                  title="Cambiar logo"
                >
                  {uploadingSlot === 'logo' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>
                {logoUrl && onRemoveLogo && (
                  <button
                    type="button"
                    onClick={onRemoveLogo}
                    className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-rose-600 text-white shadow-sm flex items-center justify-center hover:bg-rose-700 cursor-pointer"
                    title="Quitar logo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </>
            )}
          </div>

          <span className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-semibold shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            Turnos al instante
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h1 className={`${compact ? 'text-xl' : 'text-xl sm:text-2xl'} font-extrabold text-[#0F172A] leading-tight`}>
              {name || 'Tu Negocio'}
            </h1>
            <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: safeTheme.primaryColor }} />
          </div>

          {description && <p className="text-sm text-slate-600 leading-relaxed">{description}</p>}

          {(location || cleanIg) && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              {location && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 border border-[#E2E8F0] text-xs text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{location}</span>
                </span>
              )}
              {cleanIg &&
                (editable ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 border border-[#E2E8F0] text-xs text-slate-600">
                    <Instagram className="w-3.5 h-3.5 text-slate-400" />
                    <span>@{cleanIg}</span>
                  </span>
                ) : (
                  <a
                    href={`https://instagram.com/${cleanIg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 border border-[#E2E8F0] text-xs text-slate-600 hover:border-slate-300"
                  >
                    <Instagram className="w-3.5 h-3.5 text-slate-400" />
                    <span>@{cleanIg}</span>
                  </a>
                ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
