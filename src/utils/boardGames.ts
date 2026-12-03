import {
  BoardSeatColor,
  CandyCard,
  CandyColorId,
  CandyLandState,
  CandyLandmarkId,
  LudoState,
  PlayerInfo,
  SnakesLaddersDifficulty,
  SnakesLaddersState,
} from '../types/game';
import { AppThemeId, CustomThemeConfig, DEFAULT_CUSTOM_THEME } from '../types/theme';
import { cryptoRandomInt } from './tickets';

export const BOARD_SEAT_COLORS: BoardSeatColor[] = [
  'RED',
  'GREEN',
  'YELLOW',
  'BLUE',
];

export interface SeatVisualStyle {
  color: BoardSeatColor;
  label: string;
  fill: string;
  border: string;
  softBg: string;
  text: string;
  homeTint: string;
}

export interface CandyBoardPalette {
  pathColors: Record<CandyColorId, { fill: string; border: string; text: string }>;
  castleBg: string;
  castleBorder: string;
  castleText: string;
  rainbowStart: string;
  rainbowEnd: string;
  licoriceBg: string;
  licoriceText: string;
}

export interface BoardThemeSetup {
  boardTitle: string;
  snakesSubtitle: string;
  ludoSubtitle: string;
  candySubtitle: string;
  boardBg: string;
  boardBorder: string;
  tileEvenBg: string;
  tileOddBg: string;
  tileAccentBg: string;
  tileText: string;
  tileBorder: string;
  ladderRail: string;
  ladderRung: string;
  snakeBody: string;
  snakeStripe: string;
  snakeHead: string;
  safeStarBg: string;
  safeStarColor: string;
  diceBg: string;
  diceBorder: string;
  dicePip: string;
  seats: [SeatVisualStyle, SeatVisualStyle, SeatVisualStyle, SeatVisualStyle];
  candyPalette: CandyBoardPalette;
}

const DEFAULT_LIGHT_CANDY_PALETTE: CandyBoardPalette = {
  pathColors: {
    PINK: { fill: '#FB7185', border: '#E11D48', text: '#FFFFFF' },
    ORANGE: { fill: '#FB923C', border: '#EA580C', text: '#FFFFFF' },
    YELLOW: { fill: '#FACC15', border: '#CA8A04', text: '#422006' },
    GREEN: { fill: '#34D399', border: '#059669', text: '#064E3B' },
    BLUE: { fill: '#38BDF8', border: '#0284C7', text: '#082F49' },
    PURPLE: { fill: '#C084FC', border: '#9333EA', text: '#FFFFFF' },
  },
  castleBg: '#FEF08A',
  castleBorder: '#EC4899',
  castleText: '#831843',
  rainbowStart: '#EC4899',
  rainbowEnd: '#06B6D4',
  licoriceBg: '#1E293B',
  licoriceText: '#F8FAFC',
};

const DEFAULT_DARK_CANDY_PALETTE: CandyBoardPalette = {
  pathColors: {
    PINK: { fill: 'rgba(244, 63, 94, 0.85)', border: '#FDA4AF', text: '#FFFFFF' },
    ORANGE: { fill: 'rgba(249, 115, 22, 0.85)', border: '#FDBA74', text: '#FFFFFF' },
    YELLOW: { fill: 'rgba(234, 179, 8, 0.88)', border: '#FEF08A', text: '#18181B' },
    GREEN: { fill: 'rgba(16, 185, 129, 0.85)', border: '#6EE7B7', text: '#FFFFFF' },
    BLUE: { fill: 'rgba(14, 165, 233, 0.85)', border: '#7DD3FC', text: '#FFFFFF' },
    PURPLE: { fill: 'rgba(168, 85, 247, 0.85)', border: '#D8B4FE', text: '#FFFFFF' },
  },
  castleBg: '#FACC15',
  castleBorder: '#F472B6',
  castleText: '#422006',
  rainbowStart: '#22D3EE',
  rainbowEnd: '#F472B6',
  licoriceBg: '#090D16',
  licoriceText: '#FDA4AF',
};

export function getBoardThemeSetup(
  theme: AppThemeId,
  customTheme?: CustomThemeConfig | null
): BoardThemeSetup {
  switch (theme) {
    case 'mario':
      return {
        boardTitle: 'Mushroom Kingdom Board',
        snakesSubtitle: 'Gold Coin Ladders & Piranha Slides',
        ludoSubtitle: 'Warp-Zone 4-Player Race',
        candySubtitle: 'Star-Road Sweet Dash',
        boardBg: '#172554',
        boardBorder: '#FACC15',
        tileEvenBg: 'rgba(30, 58, 138, 0.92)',
        tileOddBg: 'rgba(29, 78, 216, 0.88)',
        tileAccentBg: 'rgba(250, 204, 21, 0.24)',
        tileText: '#FFFFFF',
        tileBorder: 'rgba(250, 204, 21, 0.28)',
        ladderRail: '#FACC15',
        ladderRung: '#FEF08A',
        snakeBody: '#16A34A',
        snakeStripe: '#86EFAC',
        snakeHead: '#EF4444',
        safeStarBg: 'rgba(250, 204, 21, 0.28)',
        safeStarColor: '#FACC15',
        diceBg: '#FEF08A',
        diceBorder: '#CA8A04',
        dicePip: '#7F1D1D',
        seats: [
          { color: 'RED', label: 'Red', fill: '#EF4444', border: '#FECACA', softBg: 'rgba(239, 68, 68, 0.24)', text: '#FFFFFF', homeTint: 'rgba(239, 68, 68, 0.32)' },
          { color: 'GREEN', label: 'Green', fill: '#22C55E', border: '#BBF7D0', softBg: 'rgba(34, 197, 94, 0.24)', text: '#FFFFFF', homeTint: 'rgba(34, 197, 94, 0.32)' },
          { color: 'YELLOW', label: 'Gold', fill: '#FACC15', border: '#FEF9C3', softBg: 'rgba(250, 204, 21, 0.26)', text: '#422006', homeTint: 'rgba(250, 204, 21, 0.34)' },
          { color: 'BLUE', label: 'Blue', fill: '#38BDF8', border: '#E0F2FE', softBg: 'rgba(56, 189, 248, 0.24)', text: '#082F49', homeTint: 'rgba(56, 189, 248, 0.32)' },
        ],
        candyPalette: DEFAULT_DARK_CANDY_PALETTE,
      };

    case 'hello-kitty':
      return {
        boardTitle: 'Pastel Ribbon Board',
        snakesSubtitle: 'Candy Ladders & Berry Ribbons',
        ludoSubtitle: 'Sweet Pastel Token Race',
        candySubtitle: 'Sugar Ribbon Castle Trail',
        boardBg: '#FFF5F9',
        boardBorder: '#F472B6',
        tileEvenBg: '#FFFFFF',
        tileOddBg: '#FCE7F3',
        tileAccentBg: '#FBCFE8',
        tileText: '#500724',
        tileBorder: 'rgba(244, 114, 182, 0.38)',
        ladderRail: '#EC4899',
        ladderRung: '#F9A8D4',
        snakeBody: '#9333EA',
        snakeStripe: '#F472B6',
        snakeHead: '#E11D48',
        safeStarBg: '#FCE7F3',
        safeStarColor: '#DB2777',
        diceBg: '#FFFFFF',
        diceBorder: '#EC4899',
        dicePip: '#BE185D',
        seats: [
          { color: 'RED', label: 'Berry', fill: '#F43F5E', border: '#FFE4E6', softBg: 'rgba(244, 63, 94, 0.16)', text: '#FFFFFF', homeTint: 'rgba(244, 63, 94, 0.22)' },
          { color: 'GREEN', label: 'Mint', fill: '#10B981', border: '#D1FAE5', softBg: 'rgba(16, 185, 129, 0.16)', text: '#FFFFFF', homeTint: 'rgba(16, 185, 129, 0.22)' },
          { color: 'YELLOW', label: 'Honey', fill: '#F59E0B', border: '#FEF3C7', softBg: 'rgba(245, 158, 11, 0.18)', text: '#FFFFFF', homeTint: 'rgba(245, 158, 11, 0.24)' },
          { color: 'BLUE', label: 'Sky', fill: '#8B5CF6', border: '#EDE9FE', softBg: 'rgba(139, 92, 246, 0.16)', text: '#FFFFFF', homeTint: 'rgba(139, 92, 246, 0.22)' },
        ],
        candyPalette: DEFAULT_LIGHT_CANDY_PALETTE,
      };

    case 'airlines':
      return {
        boardTitle: 'Skyway Flight Board',
        snakesSubtitle: 'Jetway Ladders & Turbulence Drops',
        ludoSubtitle: 'Runway 4-Gate Departure',
        candySubtitle: 'Cloudtop Treat Route',
        boardBg: '#F0F9FF',
        boardBorder: '#0284C7',
        tileEvenBg: '#FFFFFF',
        tileOddBg: '#E0F2FE',
        tileAccentBg: '#BAE6FD',
        tileText: '#0B2545',
        tileBorder: 'rgba(2, 132, 199, 0.28)',
        ladderRail: '#0284C7',
        ladderRung: '#38BDF8',
        snakeBody: '#D97706',
        snakeStripe: '#FDE68A',
        snakeHead: '#B45309',
        safeStarBg: '#FEF3C7',
        safeStarColor: '#D97706',
        diceBg: '#FFFFFF',
        diceBorder: '#0284C7',
        dicePip: '#0B2545',
        seats: [
          { color: 'RED', label: 'Coral', fill: '#E11D48', border: '#FFE4E6', softBg: 'rgba(225, 29, 72, 0.15)', text: '#FFFFFF', homeTint: 'rgba(225, 29, 72, 0.22)' },
          { color: 'GREEN', label: 'Emerald', fill: '#059669', border: '#D1FAE5', softBg: 'rgba(5, 150, 105, 0.15)', text: '#FFFFFF', homeTint: 'rgba(5, 150, 105, 0.22)' },
          { color: 'YELLOW', label: 'Amber', fill: '#D97706', border: '#FEF3C7', softBg: 'rgba(217, 119, 6, 0.16)', text: '#FFFFFF', homeTint: 'rgba(217, 119, 6, 0.24)' },
          { color: 'BLUE', label: 'Cobalt', fill: '#0284C7', border: '#E0F2FE', softBg: 'rgba(2, 132, 199, 0.15)', text: '#FFFFFF', homeTint: 'rgba(2, 132, 199, 0.22)' },
        ],
        candyPalette: DEFAULT_LIGHT_CANDY_PALETTE,
      };

    case 'street-fighter':
      return {
        boardTitle: 'Arcade Ring Board',
        snakesSubtitle: 'Cyber Ladders & Knockout Slides',
        ludoSubtitle: 'Champion Clash Arena',
        candySubtitle: 'Neon Sugar Rush Trail',
        boardBg: '#16091A',
        boardBorder: '#EF4444',
        tileEvenBg: 'rgba(37, 18, 47, 0.92)',
        tileOddBg: 'rgba(22, 9, 26, 0.92)',
        tileAccentBg: 'rgba(34, 211, 238, 0.2)',
        tileText: '#FFFFFF',
        tileBorder: 'rgba(34, 211, 238, 0.28)',
        ladderRail: '#22D3EE',
        ladderRung: '#A5F3FC',
        snakeBody: '#EF4444',
        snakeStripe: '#FACC15',
        snakeHead: '#F97316',
        safeStarBg: 'rgba(250, 204, 21, 0.24)',
        safeStarColor: '#FACC15',
        diceBg: '#1E0B18',
        diceBorder: '#22D3EE',
        dicePip: '#FACC15',
        seats: [
          { color: 'RED', label: 'Crimson', fill: '#EF4444', border: '#FECACA', softBg: 'rgba(239, 68, 68, 0.22)', text: '#FFFFFF', homeTint: 'rgba(239, 68, 68, 0.3)' },
          { color: 'GREEN', label: 'Venom', fill: '#10B981', border: '#A7F3D0', softBg: 'rgba(16, 185, 129, 0.22)', text: '#FFFFFF', homeTint: 'rgba(16, 185, 129, 0.3)' },
          { color: 'YELLOW', label: 'Volt', fill: '#FACC15', border: '#FEF9C3', softBg: 'rgba(250, 204, 21, 0.22)', text: '#18181B', homeTint: 'rgba(250, 204, 21, 0.3)' },
          { color: 'BLUE', label: 'Cyber', fill: '#22D3EE', border: '#CFFAFE', softBg: 'rgba(34, 211, 238, 0.22)', text: '#083344', homeTint: 'rgba(34, 211, 238, 0.3)' },
        ],
        candyPalette: DEFAULT_DARK_CANDY_PALETTE,
      };

    case 'rainbow':
      return {
        boardTitle: 'Prism Party Board',
        snakesSubtitle: 'Rainbow Ladders & Aurora Snakes',
        ludoSubtitle: 'Prism 4-Color Race',
        candySubtitle: 'Prism Candy Kingdom',
        boardBg: '#181234',
        boardBorder: '#EC4899',
        tileEvenBg: 'rgba(30, 22, 59, 0.9)',
        tileOddBg: 'rgba(20, 15, 44, 0.9)',
        tileAccentBg: 'rgba(34, 211, 238, 0.22)',
        tileText: '#FFFFFF',
        tileBorder: 'rgba(196, 181, 253, 0.28)',
        ladderRail: '#22D3EE',
        ladderRung: '#F472B6',
        snakeBody: '#F43F5E',
        snakeStripe: '#FDE047',
        snakeHead: '#EC4899',
        safeStarBg: 'rgba(251, 191, 36, 0.24)',
        safeStarColor: '#FDE047',
        diceBg: '#1E163B',
        diceBorder: '#F472B6',
        dicePip: '#67E8F9',
        seats: [
          { color: 'RED', label: 'Magenta', fill: '#EC4899', border: '#FCE7F3', softBg: 'rgba(236, 72, 153, 0.24)', text: '#FFFFFF', homeTint: 'rgba(236, 72, 153, 0.32)' },
          { color: 'GREEN', label: 'Mint', fill: '#10B981', border: '#D1FAE5', softBg: 'rgba(16, 185, 129, 0.24)', text: '#FFFFFF', homeTint: 'rgba(16, 185, 129, 0.32)' },
          { color: 'YELLOW', label: 'Sun', fill: '#FBBF24', border: '#FEF3C7', softBg: 'rgba(251, 191, 36, 0.24)', text: '#451A03', homeTint: 'rgba(251, 191, 36, 0.32)' },
          { color: 'BLUE', label: 'Aqua', fill: '#06B6D4', border: '#CFFAFE', softBg: 'rgba(6, 182, 212, 0.24)', text: '#FFFFFF', homeTint: 'rgba(6, 182, 212, 0.32)' },
        ],
        candyPalette: DEFAULT_DARK_CANDY_PALETTE,
      };

    case 'light':
      return {
        boardTitle: 'Studio Daylight Board',
        snakesSubtitle: 'Emerald Ladders & Amber Snakes',
        ludoSubtitle: 'Classic Studio Match',
        candySubtitle: 'Daylight Candy Path',
        boardBg: '#F8FAFC',
        boardBorder: '#CBD5E1',
        tileEvenBg: '#FFFFFF',
        tileOddBg: '#F1F5F9',
        tileAccentBg: '#ECFDF5',
        tileText: '#0F172A',
        tileBorder: '#CBD5E1',
        ladderRail: '#059669',
        ladderRung: '#34D399',
        snakeBody: '#E11D48',
        snakeStripe: '#FDE68A',
        snakeHead: '#BE123C',
        safeStarBg: '#FEF3C7',
        safeStarColor: '#D97706',
        diceBg: '#FFFFFF',
        diceBorder: '#059669',
        dicePip: '#0F172A',
        seats: [
          { color: 'RED', label: 'Rose', fill: '#E11D48', border: '#FFE4E6', softBg: 'rgba(225, 29, 72, 0.14)', text: '#FFFFFF', homeTint: 'rgba(225, 29, 72, 0.2)' },
          { color: 'GREEN', label: 'Emerald', fill: '#059669', border: '#D1FAE5', softBg: 'rgba(5, 150, 105, 0.14)', text: '#FFFFFF', homeTint: 'rgba(5, 150, 105, 0.2)' },
          { color: 'YELLOW', label: 'Amber', fill: '#D97706', border: '#FEF3C7', softBg: 'rgba(217, 119, 6, 0.14)', text: '#FFFFFF', homeTint: 'rgba(217, 119, 6, 0.22)' },
          { color: 'BLUE', label: 'Royal', fill: '#2563EB', border: '#DBEAFE', softBg: 'rgba(37, 99, 235, 0.14)', text: '#FFFFFF', homeTint: 'rgba(37, 99, 235, 0.2)' },
        ],
        candyPalette: DEFAULT_LIGHT_CANDY_PALETTE,
      };

    case 'custom': {
      const cfg = customTheme ?? DEFAULT_CUSTOM_THEME;
      const isLight = cfg.isLight;
      return {
        boardTitle: `${cfg.name} Board`,
        snakesSubtitle: 'Custom Theme Ladders & Snakes',
        ludoSubtitle: `${cfg.name} 4-Player Race`,
        candySubtitle: `${cfg.name} Sweet Path`,
        boardBg: cfg.backgroundColor,
        boardBorder: cfg.accentColor,
        tileEvenBg: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(15, 23, 42, 0.86)',
        tileOddBg: isLight ? 'rgba(241,245,249,0.92)' : 'rgba(30, 41, 59, 0.86)',
        tileAccentBg: isLight ? 'rgba(226,232,240,0.85)' : 'rgba(255,255,255,0.12)',
        tileText: isLight ? '#0F172A' : '#FFFFFF',
        tileBorder: isLight ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.16)',
        ladderRail: cfg.accentColor,
        ladderRung: cfg.secondaryColor,
        snakeBody: cfg.secondaryColor,
        snakeStripe: cfg.accentColor,
        snakeHead: '#EF4444',
        safeStarBg: isLight ? 'rgba(254, 243, 199, 0.9)' : 'rgba(245, 158, 11, 0.24)',
        safeStarColor: cfg.secondaryColor,
        diceBg: isLight ? '#FFFFFF' : '#0F172A',
        diceBorder: cfg.accentColor,
        dicePip: isLight ? '#0F172A' : '#FFFFFF',
        seats: [
          { color: 'RED', label: 'Rose', fill: '#EF4444', border: '#FECACA', softBg: 'rgba(239, 68, 68, 0.2)', text: '#FFFFFF', homeTint: 'rgba(239, 68, 68, 0.26)' },
          { color: 'GREEN', label: 'Emerald', fill: cfg.accentColor, border: '#FFFFFF', softBg: 'rgba(16, 185, 129, 0.2)', text: '#FFFFFF', homeTint: 'rgba(16, 185, 129, 0.26)' },
          { color: 'YELLOW', label: 'Gold', fill: cfg.secondaryColor, border: '#FFFFFF', softBg: 'rgba(245, 158, 11, 0.22)', text: '#0F172A', homeTint: 'rgba(245, 158, 11, 0.28)' },
          { color: 'BLUE', label: 'Sky', fill: '#38BDF8', border: '#E0F2FE', softBg: 'rgba(56, 189, 248, 0.2)', text: '#082F49', homeTint: 'rgba(56, 189, 248, 0.26)' },
        ],
        candyPalette: isLight
          ? { ...DEFAULT_LIGHT_CANDY_PALETTE, castleBorder: cfg.accentColor }
          : { ...DEFAULT_DARK_CANDY_PALETTE, castleBorder: cfg.accentColor },
      };
    }

    default:
      return {
        boardTitle: 'Midnight Velvet Board',
        snakesSubtitle: 'Emerald Ladders & Crimson Snakes',
        ludoSubtitle: 'Classic 4-Corner Match',
        candySubtitle: 'Midnight Candy Castle Trail',
        boardBg: '#0B1220',
        boardBorder: 'rgba(52, 211, 153, 0.45)',
        tileEvenBg: 'rgba(15, 23, 42, 0.9)',
        tileOddBg: 'rgba(22, 33, 56, 0.9)',
        tileAccentBg: 'rgba(16, 185, 129, 0.16)',
        tileText: '#F8FAFC',
        tileBorder: 'rgba(255, 255, 255, 0.12)',
        ladderRail: '#10B981',
        ladderRung: '#6EE7B7',
        snakeBody: '#F43F5E',
        snakeStripe: '#FCD34D',
        snakeHead: '#E11D48',
        safeStarBg: 'rgba(245, 158, 11, 0.22)',
        safeStarColor: '#FCD34D',
        diceBg: '#111827',
        diceBorder: '#34D399',
        dicePip: '#F8FAFC',
        seats: [
          { color: 'RED', label: 'Crimson', fill: '#F43F5E', border: '#FECDD3', softBg: 'rgba(244, 63, 94, 0.2)', text: '#FFFFFF', homeTint: 'rgba(244, 63, 94, 0.28)' },
          { color: 'GREEN', label: 'Emerald', fill: '#10B981', border: '#A7F3D0', softBg: 'rgba(16, 185, 129, 0.2)', text: '#FFFFFF', homeTint: 'rgba(16, 185, 129, 0.28)' },
          { color: 'YELLOW', label: 'Amber', fill: '#F59E0B', border: '#FEF3C7', softBg: 'rgba(245, 158, 11, 0.22)', text: '#18181B', homeTint: 'rgba(245, 158, 11, 0.28)' },
          { color: 'BLUE', label: 'Sky', fill: '#38BDF8', border: '#E0F2FE', softBg: 'rgba(56, 189, 248, 0.2)', text: '#082F49', homeTint: 'rgba(56, 189, 248, 0.28)' },
        ],
        candyPalette: DEFAULT_DARK_CANDY_PALETTE,
      };
  }
}

// ---------- SNAKES & LADDERS (Easy 100, Medium 200, Hard 500) ----------

export interface BoardJump {
  from: number;
  to: number;
}

export interface SnakesLaddersDifficultyConfig {
  id: SnakesLaddersDifficulty;
  label: string;
  maxTile: number;
  rows: number;
  gridLabel: string;
  ladders: BoardJump[];
  snakes: BoardJump[];
}

export const SNAKES_LADDERS_CONFIGS: Record<
  SnakesLaddersDifficulty,
  SnakesLaddersDifficultyConfig
> = {
  EASY: {
    id: 'EASY',
    label: 'Easy',
    maxTile: 100,
    rows: 10,
    gridLabel: '10×10 · 1–100',
    ladders: [
      { from: 4, to: 25 },
      { from: 13, to: 46 },
      { from: 33, to: 49 },
      { from: 42, to: 63 },
      { from: 50, to: 69 },
      { from: 62, to: 81 },
      { from: 74, to: 92 },
    ],
    snakes: [
      { from: 27, to: 5 },
      { from: 40, to: 3 },
      { from: 43, to: 18 },
      { from: 54, to: 31 },
      { from: 66, to: 45 },
      { from: 76, to: 58 },
      { from: 89, to: 53 },
      { from: 99, to: 41 },
    ],
  },
  MEDIUM: {
    id: 'MEDIUM',
    label: 'Medium',
    maxTile: 200,
    rows: 20,
    gridLabel: '10×20 · 1–200',
    ladders: [
      { from: 6, to: 35 },
      { from: 17, to: 58 },
      { from: 29, to: 72 },
      { from: 44, to: 85 },
      { from: 67, to: 108 },
      { from: 91, to: 132 },
      { from: 114, to: 155 },
      { from: 137, to: 178 },
      { from: 148, to: 189 },
      { from: 164, to: 193 },
    ],
    snakes: [
      { from: 32, to: 9 },
      { from: 53, to: 21 },
      { from: 79, to: 41 },
      { from: 98, to: 61 },
      { from: 120, to: 75 },
      { from: 142, to: 102 },
      { from: 159, to: 116 },
      { from: 174, to: 127 },
      { from: 184, to: 141 },
      { from: 195, to: 151 },
      { from: 199, to: 122 },
    ],
  },
  HARD: {
    id: 'HARD',
    label: 'Hard',
    maxTile: 500,
    rows: 50,
    gridLabel: '10×50 · 1–500',
    ladders: [
      { from: 8, to: 47 },
      { from: 22, to: 76 },
      { from: 54, to: 109 },
      { from: 83, to: 145 },
      { from: 118, to: 179 },
      { from: 152, to: 215 },
      { from: 186, to: 248 },
      { from: 221, to: 284 },
      { from: 256, to: 317 },
      { from: 292, to: 354 },
      { from: 325, to: 388 },
      { from: 361, to: 423 },
      { from: 394, to: 452 },
      { from: 416, to: 468 },
      { from: 441, to: 486 },
      { from: 458, to: 493 },
    ],
    snakes: [
      { from: 39, to: 11 },
      { from: 68, to: 28 },
      { from: 97, to: 51 },
      { from: 134, to: 88 },
      { from: 167, to: 113 },
      { from: 204, to: 149 },
      { from: 238, to: 181 },
      { from: 271, to: 212 },
      { from: 306, to: 244 },
      { from: 339, to: 277 },
      { from: 372, to: 309 },
      { from: 405, to: 342 },
      { from: 432, to: 366 },
      { from: 463, to: 399 },
      { from: 479, to: 412 },
      { from: 489, to: 428 },
      { from: 495, to: 382 },
      { from: 499, to: 351 },
    ],
  },
};

export const SNAKES_LADDERS_LADDERS = SNAKES_LADDERS_CONFIGS.EASY.ladders;
export const SNAKES_LADDERS_SNAKES = SNAKES_LADDERS_CONFIGS.EASY.snakes;

export function getSnakeLadderTileCenter(
  tile: number,
  maxTile = 100
): { x: number; y: number } {
  const totalRows = Math.max(10, Math.round(maxTile / 10));
  const clamped = Math.max(1, Math.min(maxTile, tile));
  const rowFromBottom = Math.floor((clamped - 1) / 10);
  const row = totalRows - 1 - rowFromBottom;
  const offset = (clamped - 1) % 10;
  const col = rowFromBottom % 2 === 0 ? offset : 9 - offset;
  return { x: col * 10 + 5, y: row * 10 + 5 };
}

export function getTileNumberAtGrid(
  row: number,
  col: number,
  totalRows = 10
): number {
  const rowFromBottom = totalRows - 1 - row;
  const base = rowFromBottom * 10;
  const offset = rowFromBottom % 2 === 0 ? col + 1 : 10 - col;
  return base + offset;
}

export function assignSeatIndices(players: PlayerInfo[]): Record<string, number> {
  const map: Record<string, number> = {};
  if (players.length === 2) {
    map[players[0].id] = 0;
    map[players[1].id] = 2;
    return map;
  }
  players.forEach((p, idx) => {
    map[p.id] = idx % 4;
  });
  return map;
}

export function createInitialSnakesLaddersState(
  players: PlayerInfo[],
  difficulty: SnakesLaddersDifficulty = 'EASY'
): SnakesLaddersState {
  const cfg = SNAKES_LADDERS_CONFIGS[difficulty] ?? SNAKES_LADDERS_CONFIGS.EASY;
  const positions: Record<string, number> = {};
  const seatByPlayerId = assignSeatIndices(players);
  players.forEach((p) => {
    positions[p.id] = 0;
  });
  return {
    difficulty: cfg.id,
    maxTile: cfg.maxTile,
    positions,
    seatByPlayerId,
    lastDice: null,
    lastActorId: null,
    lastEventText: `${players[0]?.name || 'Host'} rolls first! Roll to start (${cfg.label} · 1–${cfg.maxTile}). Climb a ladder for a bonus roll!`,
    lastEventKind: 'START',
    consecutiveSixes: 0,
  };
}

// ---------- CANDY LAND (8x8 Serpentine Sweet Path, 1..64) ----------

export const CANDY_LAND_TOTAL_TILES = 64;

export const CANDY_COLOR_ORDER: CandyColorId[] = [
  'PINK',
  'ORANGE',
  'YELLOW',
  'GREEN',
  'BLUE',
  'PURPLE',
];

export const CANDY_COLOR_LABELS: Record<CandyColorId, string> = {
  PINK: 'Strawberry Pink',
  ORANGE: 'Tangerine Orange',
  YELLOW: 'Lemon Drop',
  GREEN: 'Mint Green',
  BLUE: 'Blueberry Sky',
  PURPLE: 'Grape Plum',
};

export interface CandyLandmarkDef {
  id: CandyLandmarkId;
  tile: number;
  label: string;
}

export const CANDY_LAND_LANDMARKS: CandyLandmarkDef[] = [
  { id: 'PEPPERMINT', tile: 9, label: 'Peppermint Forest' },
  { id: 'GUMDROP', tile: 21, label: 'Gumdrop Mountain' },
  { id: 'LOLLIPOP', tile: 34, label: 'Lollipop Woods' },
  { id: 'ICECREAM', tile: 46, label: 'Ice Cream Slopes' },
  { id: 'FROSTING', tile: 57, label: 'Frosting Palace' },
];

export interface CandyShortcutDef {
  from: number;
  to: number;
  label: string;
}

export const CANDY_LAND_SHORTCUTS: CandyShortcutDef[] = [
  { from: 5, to: 38, label: 'Rainbow Trail' },
  { from: 23, to: 44, label: 'Gumdrop Pass' },
];

export const CANDY_LAND_LICORICE_TILES: Record<number, string> = {
  29: 'Licorice Lagoon',
  49: 'Sticky Caramel Pit',
};

export function getCandyTileColor(tile: number): CandyColorId {
  return CANDY_COLOR_ORDER[(Math.max(1, tile) - 1) % CANDY_COLOR_ORDER.length];
}

export function getCandyTileCoord(tile: number): [number, number] {
  const clamped = Math.max(1, Math.min(CANDY_LAND_TOTAL_TILES, tile));
  const rowFromBottom = Math.floor((clamped - 1) / 8);
  const row = 7 - rowFromBottom;
  const offset = (clamped - 1) % 8;
  const col = rowFromBottom % 2 === 0 ? offset : 7 - offset;
  return [row, col];
}

export function getCandyTileAtGrid(row: number, col: number): number {
  const rowFromBottom = 7 - row;
  const base = rowFromBottom * 8;
  const offset = rowFromBottom % 2 === 0 ? col + 1 : 8 - col;
  return base + offset;
}

export function drawRandomCandyCard(): CandyCard {
  const roll = cryptoRandomInt(1, 100);
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  if (roll <= 12) {
    const landmark =
      CANDY_LAND_LANDMARKS[cryptoRandomInt(0, CANDY_LAND_LANDMARKS.length - 1)];
    return {
      id,
      kind: 'SPECIAL',
      landmark: landmark.id,
      label: landmark.label,
    };
  }

  const color = CANDY_COLOR_ORDER[cryptoRandomInt(0, CANDY_COLOR_ORDER.length - 1)];
  const count: 1 | 2 = roll <= 74 ? 1 : 2;
  return {
    id,
    kind: 'COLOR',
    color,
    count,
    label: `${count === 2 ? 'Double ' : ''}${CANDY_COLOR_LABELS[color]}`,
  };
}

export function findNextCandyColorTile(
  currentPos: number,
  color: CandyColorId,
  steps: 1 | 2
): number {
  let matchesRemaining = steps;
  for (let tile = currentPos + 1; tile < CANDY_LAND_TOTAL_TILES; tile++) {
    if (getCandyTileColor(tile) === color) {
      matchesRemaining--;
      if (matchesRemaining === 0) return tile;
    }
  }
  return CANDY_LAND_TOTAL_TILES;
}

export function createInitialCandyLandState(
  players: PlayerInfo[]
): CandyLandState {
  const positions: Record<string, number> = {};
  const skipNextTurn: Record<string, boolean> = {};
  const seatByPlayerId = assignSeatIndices(players);
  players.forEach((p) => {
    positions[p.id] = 0;
    skipNextTurn[p.id] = false;
  });
  return {
    positions,
    seatByPlayerId,
    skipNextTurn,
    lastCard: null,
    lastActorId: null,
    lastEventText: `${players[0]?.name || 'Host'} draws first! Reach Candy Castle (Tile 64) to win.`,
    lastEventKind: 'START',
  };
}

// ---------- LUDO (15x15 Cross Track) ----------

// Clockwise 52-square main track starting from Seat 0 (Bottom-Left) entry (13, 6)
export const LUDO_MAIN_TRACK: [number, number][] = [
  // Seat 0 up col 6 (0..4)
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  // Left arm bottom row 8 (5..10)
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  // Left edge turn (11)
  [7, 0],
  // Left arm top row 6 (12..17) — Seat 1 start is idx 13 [6, 1]
  [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  // Top arm left col 6 (18..23)
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  // Top edge turn (24)
  [0, 7],
  // Top arm right col 8 (25..30) — Seat 2 start is idx 26 [1, 8]
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  // Right arm top row 6 (31..36)
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  // Right edge turn (37)
  [7, 14],
  // Right arm bottom row 8 (38..43) — Seat 3 start is idx 39 [8, 13]
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  // Bottom arm right col 8 (44..49)
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  // Bottom edge turn (50..51)
  [14, 7], [14, 6],
];

export const LUDO_SEAT_START_TRACK_INDEX = [0, 13, 26, 39] as const;

// 8 safe squares on main track: 4 start squares + 4 star squares
export const LUDO_SAFE_TRACK_INDICES = new Set<number>([
  0, 8, 13, 21, 26, 34, 39, 47,
]);

export const LUDO_STAR_TRACK_INDICES = new Set<number>([8, 21, 34, 47]);

export const LUDO_HOME_STRETCH_COORDS: Record<number, [number, number][]> = {
  0: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  1: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  2: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  3: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
};

export const LUDO_YARD_TOKEN_COORDS: Record<number, [number, number][]> = {
  0: [[10.5, 1.5], [10.5, 3.5], [12.5, 1.5], [12.5, 3.5]],
  1: [[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]],
  2: [[1.5, 10.5], [1.5, 12.5], [3.5, 10.5], [3.5, 12.5]],
  3: [[10.5, 10.5], [10.5, 12.5], [12.5, 10.5], [12.5, 12.5]],
};

export const LUDO_CENTER_FINISH_COORDS: Record<number, [number, number]> = {
  0: [7.8, 7],
  1: [7, 6.2],
  2: [6.2, 7],
  3: [7, 7.8],
};

export function getLudoGlobalTrackIndex(
  seatIndex: number,
  progress: number
): number | null {
  if (progress < 0 || progress > 50) return null;
  return (LUDO_SEAT_START_TRACK_INDEX[seatIndex] + progress) % 52;
}

export function getLudoTokenBoardCoord(
  seatIndex: number,
  progress: number,
  tokenIndex: number
): [number, number] {
  if (progress < 0) {
    return LUDO_YARD_TOKEN_COORDS[seatIndex][tokenIndex % 4];
  }
  if (progress <= 50) {
    const idx = getLudoGlobalTrackIndex(seatIndex, progress)!;
    return LUDO_MAIN_TRACK[idx];
  }
  if (progress <= 55) {
    return LUDO_HOME_STRETCH_COORDS[seatIndex][progress - 51];
  }
  return LUDO_CENTER_FINISH_COORDS[seatIndex];
}

export function getValidLudoTokenIndices(
  tokens: [number, number, number, number],
  dice: number
): number[] {
  const valid: number[] = [];
  for (let i = 0; i < 4; i++) {
    const pos = tokens[i];
    if (pos === -1) {
      if (dice === 6) valid.push(i);
    } else if (pos < 56 && pos + dice <= 56) {
      valid.push(i);
    }
  }
  return valid;
}

export function createInitialLudoState(players: PlayerInfo[]): LudoState {
  const tokens: Record<string, [number, number, number, number]> = {};
  const seatByPlayerId = assignSeatIndices(players);
  players.forEach((p) => {
    tokens[p.id] = [-1, -1, -1, -1];
  });
  return {
    tokens,
    seatByPlayerId,
    lastDice: null,
    pendingRoll: null,
    consecutiveSixes: 0,
    lastActorId: null,
    lastEventText: `${players[0]?.name || 'Host'} rolls first! Roll a 6 to deploy a token.`,
    lastEventKind: 'START',
  };
}
