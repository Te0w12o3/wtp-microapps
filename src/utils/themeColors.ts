export type ButtonStyle = 'rounded' | 'pill' | 'sharp';
export type CoverGradientId = 'ocean' | 'rose' | 'sage' | 'sand' | 'violet' | 'slate';

export interface MicroAppTheme {
  primaryColor: string;
  backgroundColor: string;
  buttonStyle: ButtonStyle;
  coverGradient: CoverGradientId;
}

export const DEFAULT_THEME: MicroAppTheme = {
  primaryColor: '#2563EB',
  backgroundColor: '#F8FAFC',
  buttonStyle: 'rounded',
  coverGradient: 'ocean',
};

export interface ThemePreset {
  id: string;
  name: string;
  theme: MicroAppTheme;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'wtp-blue',
    name: 'Azul WTP',
    theme: {
      primaryColor: '#2563EB',
      backgroundColor: '#F8FAFC',
      buttonStyle: 'rounded',
      coverGradient: 'ocean',
    },
  },
  {
    id: 'wellness-rose',
    name: 'Rosa Bienestar',
    theme: {
      primaryColor: '#DB2777',
      backgroundColor: '#FFF5F7',
      buttonStyle: 'pill',
      coverGradient: 'rose',
    },
  },
  {
    id: 'botanical-sage',
    name: 'Verde Botánico',
    theme: {
      primaryColor: '#059669',
      backgroundColor: '#F4FBF7',
      buttonStyle: 'rounded',
      coverGradient: 'sage',
    },
  },
  {
    id: 'spa-sand',
    name: 'Arena & Spa',
    theme: {
      primaryColor: '#B45309',
      backgroundColor: '#FDFBF7',
      buttonStyle: 'rounded',
      coverGradient: 'sand',
    },
  },
  {
    id: 'studio-violet',
    name: 'Violeta Estudio',
    theme: {
      primaryColor: '#7C3AED',
      backgroundColor: '#FAF7FF',
      buttonStyle: 'pill',
      coverGradient: 'violet',
    },
  },
  {
    id: 'minimal-slate',
    name: 'Grafito Minimal',
    theme: {
      primaryColor: '#0F172A',
      backgroundColor: '#F8FAFC',
      buttonStyle: 'sharp',
      coverGradient: 'slate',
    },
  },
];

export const COVER_GRADIENTS: Record<CoverGradientId, { label: string; css: string }> = {
  ocean: {
    label: 'Océano',
    css: 'linear-gradient(135deg, #004AC6 0%, #2563EB 55%, #60A5FA 100%)',
  },
  rose: {
    label: 'Rosa Spa',
    css: 'linear-gradient(135deg, #9D174D 0%, #DB2777 55%, #F472B6 100%)',
  },
  sage: {
    label: 'Botánico',
    css: 'linear-gradient(135deg, #065F46 0%, #059669 55%, #34D399 100%)',
  },
  sand: {
    label: 'Arena Cálida',
    css: 'linear-gradient(135deg, #78350F 0%, #B45309 55%, #F59E0B 100%)',
  },
  violet: {
    label: 'Lavanda',
    css: 'linear-gradient(135deg, #4C1D95 0%, #7C3AED 55%, #A78BFA 100%)',
  },
  slate: {
    label: 'Grafito',
    css: 'linear-gradient(135deg, #0F172A 0%, #334155 55%, #64748B 100%)',
  },
};

export const BUTTON_RADIUS_MAP: Record<ButtonStyle, string> = {
  rounded: 'rounded-xl',
  pill: 'rounded-full',
  sharp: 'rounded-md',
};

export function normalizeHex(hex: string | undefined, fallback: string): string {
  if (!hex) return fallback;
  const trimmed = hex.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

export function normalizeTheme(raw?: Partial<MicroAppTheme>): MicroAppTheme {
  const validButton: ButtonStyle =
    raw?.buttonStyle === 'pill' || raw?.buttonStyle === 'sharp' ? raw.buttonStyle : 'rounded';
  const validGradient: CoverGradientId =
    raw?.coverGradient && raw.coverGradient in COVER_GRADIENTS ? raw.coverGradient : 'ocean';

  return {
    primaryColor: normalizeHex(raw?.primaryColor, DEFAULT_THEME.primaryColor),
    backgroundColor: normalizeHex(raw?.backgroundColor, DEFAULT_THEME.backgroundColor),
    buttonStyle: validButton,
    coverGradient: validGradient,
  };
}

export function getContrastTextColor(hex: string): '#FFFFFF' | '#0F172A' {
  const clean = normalizeHex(hex, '#2563EB').slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.45 ? '#0F172A' : '#FFFFFF';
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = normalizeHex(hex, '#2563EB').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
