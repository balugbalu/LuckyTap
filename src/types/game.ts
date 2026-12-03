export type GameMode =
  | 'BINGO_25'
  | 'HOUSIE_99'
  | 'SNAKES_LADDERS'
  | 'LUDO'
  | 'CANDY_LAND';
export type RoomPrivacy = 'PUBLIC' | 'PRIVATE';
export type RoomPhase = 'LOBBY' | 'PLAYING' | 'FINISHED';

export type SnakesLaddersDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type CoinIconPackId =
  | 'CLASSIC'
  | 'ROYALTY'
  | 'COSMOS'
  | 'TREATS'
  | 'ARCADE'
  | 'PETS';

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
export type BoardPatternId =
  | 'SNAKES_LADDERS_WIN'
  | 'LUDO_WIN'
  | 'CANDY_LAND_WIN';

export type PatternId = BingoPatternId | HousiePatternId | BoardPatternId;

export type BingoTicket = number[][]; // 5x5
export type HousieTicket = (number | null)[][]; // 3x9
export type GameTicket = BingoTicket | HousieTicket;

export type BoardSeatColor = 'RED' | 'GREEN' | 'YELLOW' | 'BLUE';

export interface SnakesLaddersState {
  difficulty: SnakesLaddersDifficulty;
  maxTile: number; // 100 (Easy), 200 (Medium), 500 (Hard)
  positions: Record<string, number>; // playerId -> 0..maxTile
  seatByPlayerId: Record<string, number>; // playerId -> 0..3
  lastDice: number | null;
  lastActorId: string | null;
  lastEventText: string;
  lastEventKind: 'ROLL' | 'LADDER' | 'SNAKE' | 'BOUNCE' | 'WIN' | 'START';
  consecutiveSixes: number;
}

export interface LudoState {
  // -1 = yard, 0..50 = main track steps from seat start, 51..55 = home stretch, 56 = home finish
  tokens: Record<string, [number, number, number, number]>;
  seatByPlayerId: Record<string, number>; // playerId -> 0..3
  lastDice: number | null;
  pendingRoll: number | null;
  consecutiveSixes: number;
  lastActorId: string | null;
  lastEventText: string;
  lastEventKind: 'ROLL' | 'DEPLOY' | 'MOVE' | 'CAPTURE' | 'HOME' | 'PASS' | 'WIN' | 'START';
}

export type CandyColorId =
  | 'PINK'
  | 'ORANGE'
  | 'YELLOW'
  | 'GREEN'
  | 'BLUE'
  | 'PURPLE';

export type CandyLandmarkId =
  | 'PEPPERMINT'
  | 'GUMDROP'
  | 'LOLLIPOP'
  | 'ICECREAM'
  | 'FROSTING';

export interface CandyCard {
  id: string;
  kind: 'COLOR' | 'SPECIAL';
  color?: CandyColorId;
  count?: 1 | 2;
  landmark?: CandyLandmarkId;
  label: string;
}

export interface CandyLandState {
  positions: Record<string, number>; // playerId -> 0..64
  seatByPlayerId: Record<string, number>; // playerId -> 0..3
  skipNextTurn: Record<string, boolean>; // playerId -> sticky licorice skip flag
  lastCard: CandyCard | null;
  lastActorId: string | null;
  lastEventText: string;
  lastEventKind:
    | 'START'
    | 'MOVE'
    | 'SHORTCUT'
    | 'LICORICE'
    | 'LANDMARK'
    | 'SKIP'
    | 'WIN';
}

export interface PlayerInfo {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
  connected: boolean;
  daubCount: number;
  coinPack?: CoinIconPackId;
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
  roomGuid: string;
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
  snakesLaddersDifficulty?: SnakesLaddersDifficulty;
  snakesLaddersState?: SnakesLaddersState | null;
  ludoState?: LudoState | null;
  candyLandState?: CandyLandState | null;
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
  SNAKES_LADDERS: {
    id: 'SNAKES_LADDERS',
    label: 'Snakes & Ladders · Easy / Med / Hard',
    shortLabel: 'Snakes & Ladders',
    maxNumber: 500,
    minPlayers: 2,
    maxPlayers: 4,
    turnRuleDescription:
      'Roll dice, climb ladders for a bonus turn, dodge snakes, and finish Easy (100), Medium (200), or Hard (500).',
    ticketDescription:
      'Selectable 100, 200, or 500 tile themed board styled to your active theme.',
  },
  LUDO: {
    id: 'LUDO',
    label: 'Ludo · 4-Token Race',
    shortLabel: 'Ludo',
    maxNumber: 56,
    minPlayers: 2,
    maxPlayers: 4,
    turnRuleDescription: 'Roll a 6 to launch tokens, capture rivals on unsafe tiles, and bring all 4 home.',
    ticketDescription: '15×15 classic cross board styled to match your active theme.',
  },
  CANDY_LAND: {
    id: 'CANDY_LAND',
    label: 'Candy Land · Sweet Path Race',
    shortLabel: 'Candy Land',
    maxNumber: 64,
    minPlayers: 2,
    maxPlayers: 4,
    turnRuleDescription:
      'Draw color or sweet cards to race along the 64-tile path, ride Rainbow shortcuts, and reach Candy Castle.',
    ticketDescription:
      '8×8 serpentine sweet path with Rainbow bridges, Licorice traps & landmark cards.',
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
  SNAKES_LADDERS_WIN: 'Reached the Top Tile',
  LUDO_WIN: 'All 4 Tokens Home',
  CANDY_LAND_WIN: 'Reached Candy Castle',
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
  | {
      type: 'JOIN_REQUEST';
      name: string;
      accessKey?: string;
      expectedGuid?: string;
      clientToken: string;
      coinPack?: CoinIconPackId;
    }
  | { type: 'SHUFFLE_TICKET'; ticket: GameTicket }
  | { type: 'PICK_NUMBER'; number: number }
  | { type: 'UPDATE_DAUB_COUNT'; daubCount: number }
  | { type: 'CLAIM_WIN'; pattern: PatternId; daubedNumbers: number[] }
  | { type: 'ROLL_BOARD_DICE' }
  | { type: 'MOVE_LUDO_TOKEN'; tokenIndex: number }
  | { type: 'DRAW_CANDY_CARD' }
  | { type: 'SET_COIN_PACK'; coinPack: CoinIconPackId }
  | { type: 'SHARE_THEME'; theme: SharedThemePayload['theme'] };

export type HostMessage =
  | {
      type: 'JOIN_ACCEPTED';
      playerId: string;
      state: PublicRoomState;
      ticket: GameTicket | null;
    }
  | { type: 'AUTH_REQUIRED'; roomName: string; mode: GameMode }
  | { type: 'JOIN_REJECTED'; reason: string }
  | { type: 'STATE_SYNC'; state: PublicRoomState }
  | { type: 'TICKET_UPDATED'; ticket: GameTicket }
  | { type: 'NEW_ROUND_TICKET'; ticket: GameTicket | null }
  | { type: 'WIN_REJECTED'; reason: string }
  | { type: 'THEME_SHARED'; shared: SharedThemePayload }
  | { type: 'ROOM_CLOSED'; reason: string }
  | { type: 'TOAST'; message: string; variant?: 'info' | 'success' | 'error' };

export type ConnectionPhase =
  | 'IDLE'
  | 'CREATING_ROOM'
  | 'CONNECTING'
  | 'NEEDS_ACCESS_KEY'
  | 'IN_ROOM';
