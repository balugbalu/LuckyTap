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
  | 'street-fighter';

export interface ThemeOption {
  id: AppThemeId;
  label: string;
  shortLabel: string;
  swatch: [string, string, string];
  isLight: boolean;
  imageUrl: string | null;
  backdropOverlay: string;
}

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
    backdropOverlay: 'rgba(248, 250, 252, 0.38)',
  },
  {
    id: 'rainbow',
    label: 'Rainbow',
    shortLabel: 'Rainbow',
    swatch: ['#EC4899', '#F59E0B', '#06B6D4'],
    isLight: false,
    imageUrl: rainbowThemeImg,
    backdropOverlay: 'rgba(13, 10, 32, 0.45)',
  },
  {
    id: 'mario',
    label: 'Mario',
    shortLabel: 'Mario',
    swatch: ['#E52521', '#FBD000', '#1D4ED8'],
    isLight: false,
    imageUrl: marioThemeImg,
    backdropOverlay: 'rgba(15, 28, 72, 0.45)',
  },
  {
    id: 'hello-kitty',
    label: 'Hello Kitty',
    shortLabel: 'Hello Kitty',
    swatch: ['#FFF0F6', '#EC4899', '#F43F5E'],
    isLight: true,
    imageUrl: helloKittyThemeImg,
    backdropOverlay: 'rgba(255, 240, 246, 0.46)',
  },
  {
    id: 'airlines',
    label: 'Airlines',
    shortLabel: 'Airlines',
    swatch: ['#EAF4FF', '#0284C7', '#0B2545'],
    isLight: true,
    imageUrl: airlinesThemeImg,
    backdropOverlay: 'rgba(235, 246, 255, 0.42)',
  },
  {
    id: 'street-fighter',
    label: 'Street Fighter',
    shortLabel: 'Street Fighter',
    swatch: ['#16091A', '#EF4444', '#22D3EE'],
    isLight: false,
    imageUrl: streetFighterThemeImg,
    backdropOverlay: 'rgba(14, 6, 20, 0.5)',
  },
];

export const THEME_STORAGE_KEY = 'velvetcall_theme';

export function getSavedTheme(): AppThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw && THEME_OPTIONS.some((t) => t.id === raw)) {
      return raw as AppThemeId;
    }
  } catch {}
  return 'obsidian';
}
