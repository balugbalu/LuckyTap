export type GameMode = 'BINGO_25' | 'HOUSIE_99';
export type RoomPrivacy = 'PUBLIC' | 'PRIVATE';
export type RoomPhase = 'LOBBY' | 'PLAYING' | 'FINISHED';

export type BingoPatternId =
  | 'HORIZONTAL_LINE'
  | 'VERTICAL_LINE'
  | 'DIAGONAL_LINE'
  | 'BINGO_FIVE_LINES'
  | 'FOUR_CORNERS'
  | 'FULL_HOUSE';
export type HousiePatternId =
  | 'EARLY_FIVE'
  | 'TOP_LINE'
  | 'MIDDLE_LINE'
  | 'BOTTOM_LINE'
  | 'FULL_HOUSE';

export type PatternId = BingoPatternId | HousiePatternId;

export type BingoTicket = number[][]; // 5x5
export type HousieTicket = (number | null)[][]; // 3x9
export type GameTicket = BingoTicket | HousieTicket;

export interface PlayerInfo {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
  connected: boolean;
  daubCount: number;
}

export interface WinnerRecord {
  id: string;
  playerId: string;
  playerName: string;
  pattern: PatternId;
  patternLabel: string;
  claimedAt: number;
  callCountAtWin: number;
}

export interface HousiePrizeLimits {
  FULL_HOUSE: number;
  EARLY_FIVE: number;
  TOP_LINE: number;
  MIDDLE_LINE: number;
  BOTTOM_LINE: number;
}

export const DEFAULT_HOUSIE_PRIZE_LIMITS: HousiePrizeLimits = {
  FULL_HOUSE: 1,
  EARLY_FIVE: 1,
  TOP_LINE: 1,
  MIDDLE_LINE: 1,
  BOTTOM_LINE: 1,
};

export interface PublicRoomState {
  roomId: string;
  roomName: string;
  mode: GameMode;
  privacy: RoomPrivacy;
  phase: RoomPhase;
  hostId: string;
  players: PlayerInfo[];
  calledNumbers: number[];
  currentNumber: number | null;
  activeTurnPlayerId: string | null;
  turnIndex: number;
  winners: WinnerRecord[];
  roundNumber: number;
  autoDrawIntervalSec: number; // 0 = off, used in HOUSIE_99
  housiePrizeLimits: HousiePrizeLimits;
}

export interface ModeConfig {
  id: GameMode;
  label: string;
  shortLabel: string;
  maxNumber: number;
  minPlayers: number;
  maxPlayers: number;
  turnRuleDescription: string;
  ticketDescription: string;
}

export const MODE_CONFIGS: Record<GameMode, ModeConfig> = {
  BINGO_25: {
    id: 'BINGO_25',
    label: 'Bingo · 25 Numbers',
    shortLabel: 'Bingo 25',
    maxNumber: 25,
    minPlayers: 2,
    maxPlayers: 4,
    turnRuleDescription: 'Players take turns picking an uncalled number (1–25).',
    ticketDescription: '5×5 grid with unique random numbers from 1 to 25.',
  },
  HOUSIE_99: {
    id: 'HOUSIE_99',
    label: 'Housie / Tambola · 99 Numbers',
    shortLabel: 'Housie 99',
    maxNumber: 99,
    minPlayers: 2,
    maxPlayers: 100,
    turnRuleDescription: 'Host draws random numbers from 1–99 (with optional timer).',
    ticketDescription: '3×9 classic grid with 15 numbers sorted by column.',
  },
};

export const PATTERN_LABELS: Record<PatternId, string> = {
  HORIZONTAL_LINE: 'Horizontal Line',
  VERTICAL_LINE: 'Vertical Line',
  DIAGONAL_LINE: 'Diagonal Line',
  BINGO_FIVE_LINES: '5 Straight Lines (BINGO)',
  FOUR_CORNERS: 'Four Corners',
  EARLY_FIVE: 'Jaldi 5 (Early Five)',
  TOP_LINE: 'Top Line',
  MIDDLE_LINE: 'Middle Line',
  BOTTOM_LINE: 'Bottom Line',
  FULL_HOUSE: 'Full House',
};

export interface SharedThemePayload {
  id: string;
  senderId: string;
  senderName: string;
  theme: {
    name: string;
    isLight: boolean;
    backgroundColor: string;
    accentColor: string;
    secondaryColor: string;
    imageDataUrl: string | null;
  };
  sharedAt: number;
}

// PeerJS Wire Protocol
export type ClientMessage =
  | { type: 'JOIN_REQUEST'; name: string; accessKey?: string; clientToken: string }
  | { type: 'SHUFFLE_TICKET'; ticket: GameTicket }
  | { type: 'PICK_NUMBER'; number: number }
  | { type: 'UPDATE_DAUB_COUNT'; daubCount: number }
  | { type: 'CLAIM_WIN'; pattern: PatternId; daubedNumbers: number[] }
  | { type: 'SHARE_THEME'; theme: SharedThemePayload['theme'] };

export type HostMessage =
  | {
      type: 'JOIN_ACCEPTED';
      playerId: string;
      state: PublicRoomState;
      ticket: GameTicket;
    }
  | { type: 'AUTH_REQUIRED'; roomName: string; mode: GameMode }
  | { type: 'JOIN_REJECTED'; reason: string }
  | { type: 'STATE_SYNC'; state: PublicRoomState }
  | { type: 'TICKET_UPDATED'; ticket: GameTicket }
  | { type: 'NEW_ROUND_TICKET'; ticket: GameTicket }
  | { type: 'WIN_REJECTED'; reason: string }
  | { type: 'THEME_SHARED'; shared: SharedThemePayload }
  | { type: 'TOAST'; message: string; variant?: 'info' | 'success' | 'error' };

export type ConnectionPhase =
  | 'IDLE'
  | 'CREATING_ROOM'
  | 'CONNECTING'
  | 'NEEDS_ACCESS_KEY'
  | 'IN_ROOM';
