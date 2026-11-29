import type { CSSProperties } from 'react';
import lightThemeImg from '../assets/images/theme_light_sky_1795968687250.jpg';
import rainbowThemeImg from '../assets/images/theme_rainbow_prism_1795968687256.jpg';
import marioThemeImg from '../assets/images/theme_mario_world_1795968688351.jpg';
import helloKittyThemeImg from '../assets/images/theme_kitty_pastel_1795968687786.jpg';
import airlinesThemeImg from '../assets/images/theme_airlines_sky_1795968688153.jpg';
import streetFighterThemeImg from '../assets/images/theme_street_arcade_1795968688563.jpg';

export type AppThemeId =
  | 'obsidian'
  | 'light'
  | 'rainbow'
  | 'mario'
  | 'hello-kitty'
  | 'airlines'
  | 'street-fighter'
  | 'custom';

export interface ThemeOption {
  id: Exclude<AppThemeId, 'custom'>;
  label: string;
  shortLabel: string;
  swatch: [string, string, string];
  isLight: boolean;
  imageUrl: string | null;
  backdropOverlay: string;
}

export interface CustomThemeConfig {
  name: string;
  isLight: boolean;
  backgroundColor: string;
  accentColor: string;
  secondaryColor: string;
  imageDataUrl: string | null;
}

export const DEFAULT_CUSTOM_THEME: CustomThemeConfig = {
  name: 'My Theme',
  isLight: false,
  backgroundColor: '#1E1B4B',
  accentColor: '#10B981',
  secondaryColor: '#F59E0B',
  imageDataUrl: null,
};

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'obsidian',
    label: 'Obsidian Dark',
    shortLabel: 'Dark',
    swatch: ['#0B0F19', '#10B981', '#F59E0B'],
    isLight: false,
    imageUrl: null,
    backdropOverlay: 'transparent',
  },
  {
    id: 'light',
    label: 'Light',
    shortLabel: 'Light',
    swatch: ['#F8FAFC', '#059669', '#0F172A'],
    isLight: true,
    imageUrl: lightThemeImg,
    backdropOverlay: 'rgba(248, 250, 252, 0.35)',
  },
  {
    id: 'rainbow',
    label: 'Rainbow',
    shortLabel: 'Rainbow',
    swatch: ['#EC4899', '#F59E0B', '#06B6D4'],
    isLight: false,
    imageUrl: rainbowThemeImg,
    backdropOverlay: 'rgba(13, 10, 32, 0.42)',
  },
  {
    id: 'mario',
    label: 'Mario',
    shortLabel: 'Mario',
    swatch: ['#E52521', '#FBD000', '#1D4ED8'],
    isLight: false,
    imageUrl: marioThemeImg,
    backdropOverlay: 'rgba(15, 28, 72, 0.42)',
  },
  {
    id: 'hello-kitty',
    label: 'Hello Kitty',
    shortLabel: 'Hello Kitty',
    swatch: ['#FFF0F6', '#EC4899', '#F43F5E'],
    isLight: true,
    imageUrl: helloKittyThemeImg,
    backdropOverlay: 'rgba(255, 240, 246, 0.44)',
  },
  {
    id: 'airlines',
    label: 'Airlines',
    shortLabel: 'Airlines',
    swatch: ['#EAF4FF', '#0284C7', '#0B2545'],
    isLight: true,
    imageUrl: airlinesThemeImg,
    backdropOverlay: 'rgba(235, 246, 255, 0.4)',
  },
  {
    id: 'street-fighter',
    label: 'Street Fighter',
    shortLabel: 'Street Fighter',
    swatch: ['#16091A', '#EF4444', '#22D3EE'],
    isLight: false,
    imageUrl: streetFighterThemeImg,
    backdropOverlay: 'rgba(14, 6, 20, 0.48)',
  },
];

export const THEME_STORAGE_KEY = 'velvetcall_theme';
export const CUSTOM_THEME_STORAGE_KEY = 'velvetcall_custom_theme';

export function getSavedTheme(): AppThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (
      raw &&
      (raw === 'custom' || THEME_OPTIONS.some((t) => t.id === raw))
    ) {
      return raw as AppThemeId;
    }
  } catch {}
  return 'obsidian';
}

export function getSavedCustomTheme(): CustomThemeConfig | null {
  try {
    const raw = localStorage.getItem(CUSTOM_THEME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomThemeConfig>;
    return {
      name: (parsed.name || 'My Theme').slice(0, 20),
      isLight: Boolean(parsed.isLight),
      backgroundColor: parsed.backgroundColor || DEFAULT_CUSTOM_THEME.backgroundColor,
      accentColor: parsed.accentColor || DEFAULT_CUSTOM_THEME.accentColor,
      secondaryColor: parsed.secondaryColor || DEFAULT_CUSTOM_THEME.secondaryColor,
      imageDataUrl: typeof parsed.imageDataUrl === 'string' ? parsed.imageDataUrl : null,
    };
  } catch {
    return null;
  }
}

export function saveCustomTheme(cfg: CustomThemeConfig): boolean {
  try {
    localStorage.setItem(CUSTOM_THEME_STORAGE_KEY, JSON.stringify(cfg));
    return true;
  } catch {
    return false;
  }
}

export function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim());
}

export function encodeThemeShareCode(cfg: CustomThemeConfig): string {
  const payload = {
    n: (cfg.name || 'My Theme').trim().slice(0, 20) || 'My Theme',
    l: cfg.isLight ? 1 : 0,
    b: isValidHexColor(cfg.backgroundColor)
      ? cfg.backgroundColor
      : DEFAULT_CUSTOM_THEME.backgroundColor,
    a: isValidHexColor(cfg.accentColor)
      ? cfg.accentColor
      : DEFAULT_CUSTOM_THEME.accentColor,
    s: isValidHexColor(cfg.secondaryColor)
      ? cfg.secondaryColor
      : DEFAULT_CUSTOM_THEME.secondaryColor,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `VCT-${b64}`;
}

export function buildThemeShareUrl(cfg: CustomThemeConfig): string {
  const code = encodeThemeShareCode(cfg);
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('theme', code);
    return url.toString();
  } catch {
    return `?theme=${encodeURIComponent(code)}`;
  }
}

export function decodeThemeShareCode(input: string): CustomThemeConfig | null {
  try {
    let raw = input.trim();
    if (!raw) return null;

    if (raw.includes('theme=')) {
      try {
        const url = new URL(raw, 'https://velvetcall.local');
        const param = url.searchParams.get('theme');
        if (param) raw = param.trim();
      } catch {
        const idx = raw.indexOf('theme=');
        if (idx >= 0) {
          raw = decodeURIComponent(raw.slice(idx + 6).split('&')[0]);
        }
      }
    }

    if (raw.startsWith('VCT-')) {
      raw = raw.slice(4);
    }

    let b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
      b64 += '=';
    }

    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as {
      n?: unknown;
      l?: unknown;
      b?: unknown;
      a?: unknown;
      s?: unknown;
    };

    if (
      !isValidHexColor(parsed.b) ||
      !isValidHexColor(parsed.a) ||
      !isValidHexColor(parsed.s)
    ) {
      return null;
    }

    return {
      name:
        typeof parsed.n === 'string' && parsed.n.trim()
          ? parsed.n.trim().slice(0, 20)
          : 'Shared Theme',
      isLight: Boolean(parsed.l),
      backgroundColor: parsed.b,
      accentColor: parsed.a,
      secondaryColor: parsed.s,
      imageDataUrl: null,
    };
  } catch {
    return null;
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [16, 185, 129];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function isColorLight(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

export function getCustomThemeCssVars(cfg: CustomThemeConfig): CSSProperties {
  const ctaText = isColorLight(cfg.accentColor) ? '#0F172A' : '#FFFFFF';
  const daubText = ctaText;

  if (cfg.isLight) {
    return {
      '--app-bg': cfg.backgroundColor,
      '--header-bg': 'rgba(255, 255, 255, 0.88)',
      '--sticky-bar-bg': 'rgba(255, 255, 255, 0.94)',
      '--modal-backdrop': 'rgba(15, 23, 42, 0.45)',
      '--surface-bg': 'rgba(255, 255, 255, 0.84)',
      '--surface-solid': '#FFFFFF',
      '--surface-border': rgba(cfg.accentColor, 0.35),
      '--surface-shadow': '0 14px 36px -10px rgba(15, 23, 42, 0.16)',
      '--panel-bg': 'rgba(248, 250, 252, 0.88)',
      '--panel-hover': 'rgba(226, 232, 240, 0.85)',
      '--panel-border': rgba(cfg.accentColor, 0.25),
      '--text-primary': '#0F172A',
      '--text-secondary': '#1E293B',
      '--text-muted': '#475569',
      '--accent': cfg.accentColor,
      '--accent-soft': rgba(cfg.accentColor, 0.14),
      '--accent-border': rgba(cfg.accentColor, 0.55),
      '--accent-text': isColorLight(cfg.accentColor) ? '#0F172A' : cfg.accentColor,
      '--cta-bg': cfg.accentColor,
      '--cta-text': ctaText,
      '--cta-shadow': `0 10px 24px -5px ${rgba(cfg.accentColor, 0.4)}`,
      '--secondary': cfg.secondaryColor,
      '--secondary-soft': rgba(cfg.secondaryColor, 0.16),
      '--secondary-border': rgba(cfg.secondaryColor, 0.55),
      '--secondary-text': isColorLight(cfg.secondaryColor)
        ? '#78350F'
        : cfg.secondaryColor,
      '--tile-bg': '#FFFFFF',
      '--tile-border': rgba(cfg.accentColor, 0.3),
      '--tile-text': '#0F172A',
      '--tile-blank-bg': 'rgba(226, 232, 240, 0.72)',
      '--tile-blank-border': 'rgba(148, 163, 184, 0.4)',
      '--tile-blank-dot': 'rgba(100, 116, 139, 0.5)',
      '--tile-called-bg': rgba(cfg.accentColor, 0.16),
      '--tile-called-border': cfg.accentColor,
      '--tile-called-text': '#0F172A',
      '--tile-daubed-bg': cfg.accentColor,
      '--tile-daubed-border': cfg.accentColor,
      '--tile-daubed-text': daubText,
      '--tile-win-bg': rgba(cfg.secondaryColor, 0.28),
      '--tile-win-border': cfg.secondaryColor,
      '--tile-win-text': '#0F172A',
      '--glow-1': rgba(cfg.accentColor, 0.16),
      '--glow-2': rgba(cfg.secondaryColor, 0.14),
    } as CSSProperties;
  }

  return {
    '--app-bg': cfg.backgroundColor,
    '--header-bg': 'rgba(11, 15, 25, 0.84)',
    '--sticky-bar-bg': 'rgba(11, 15, 25, 0.94)',
    '--modal-backdrop': 'rgba(2, 6, 23, 0.78)',
    '--surface-bg': 'rgba(15, 23, 42, 0.76)',
    '--surface-solid': '#0F172A',
    '--surface-border': rgba(cfg.accentColor, 0.42),
    '--surface-shadow':
      'inset 0 1px 0 0 rgba(255,255,255,0.12), 0 16px 40px -12px rgba(0, 0, 0, 0.5)',
    '--panel-bg': 'rgba(2, 6, 23, 0.65)',
    '--panel-hover': 'rgba(255, 255, 255, 0.1)',
    '--panel-border': 'rgba(255, 255, 255, 0.14)',
    '--text-primary': '#FFFFFF',
    '--text-secondary': '#E2E8F0',
    '--text-muted': '#CBD5E1',
    '--accent': cfg.accentColor,
    '--accent-soft': rgba(cfg.accentColor, 0.2),
    '--accent-border': rgba(cfg.accentColor, 0.6),
    '--accent-text': isColorLight(cfg.accentColor) ? cfg.accentColor : '#F8FAFC',
    '--cta-bg': cfg.accentColor,
    '--cta-text': ctaText,
    '--cta-shadow': `0 10px 24px -5px ${rgba(cfg.accentColor, 0.42)}`,
    '--secondary': cfg.secondaryColor,
    '--secondary-soft': rgba(cfg.secondaryColor, 0.2),
    '--secondary-border': rgba(cfg.secondaryColor, 0.6),
    '--secondary-text': isColorLight(cfg.secondaryColor)
      ? cfg.secondaryColor
      : '#FEF08A',
    '--tile-bg': 'rgba(15, 23, 42, 0.82)',
    '--tile-border': rgba(cfg.accentColor, 0.3),
    '--tile-text': '#FFFFFF',
    '--tile-blank-bg': 'rgba(2, 6, 23, 0.48)',
    '--tile-blank-border': 'rgba(255, 255, 255, 0.08)',
    '--tile-blank-dot': 'rgba(255, 255, 255, 0.2)',
    '--tile-called-bg': rgba(cfg.accentColor, 0.22),
    '--tile-called-border': cfg.accentColor,
    '--tile-called-text': '#FFFFFF',
    '--tile-daubed-bg': cfg.accentColor,
    '--tile-daubed-border': '#FFFFFF',
    '--tile-daubed-text': daubText,
    '--tile-win-bg': rgba(cfg.secondaryColor, 0.32),
    '--tile-win-border': cfg.secondaryColor,
    '--tile-win-text': '#FFFFFF',
    '--glow-1': rgba(cfg.accentColor, 0.16),
    '--glow-2': rgba(cfg.secondaryColor, 0.14),
  } as CSSProperties;
}
