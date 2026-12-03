import {
  BingoPatternId,
  BingoTicket,
  GameMode,
  GameTicket,
  HousiePatternId,
  HousieTicket,
  PatternId,
} from '../types/game';

/**
 * Unbiased cryptographic random integer in [min, max] inclusive
 */
export function cryptoRandomInt(min: number, max: number): number {
  const range = max - min + 1;
  if (range <= 1) return min;
  const maxValid = Math.floor(0x100000000 / range) * range;
  const buf = new Uint32Array(1);
  let val = 0;
  do {
    crypto.getRandomValues(buf);
    val = buf[0];
  } while (val >= maxValid);
  return min + (val % range);
}

/**
 * Fisher-Yates shuffle using crypto.getRandomValues
 */
export function cryptoShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Uniform blind random draw from remaining uncalled numbers (1..maxNumber)
 */
export function drawCryptoRandomNumber(
  calledNumbers: number[],
  maxNumber: number
): number | null {
  const calledSet = new Set(calledNumbers);
  const pool: number[] = [];
  for (let n = 1; n <= maxNumber; n++) {
    if (!calledSet.has(n)) pool.push(n);
  }
  if (pool.length === 0) return null;
  const idx = cryptoRandomInt(0, pool.length - 1);
  return pool[idx];
}

/**
 * Generate unambiguous 6-character uppercase room ID
 */
export function generateRoomId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let i = 0; i < 6; i++) {
    id += alphabet[cryptoRandomInt(0, alphabet.length - 1)];
  }
  return id;
}

/**
 * Generate 4-digit numeric private room access key
 */
export function generateAccessKey(): string {
  const num = cryptoRandomInt(1000, 9999);
  return String(num);
}

export function toPeerId(roomId: string): string {
  return `velvetcall-room-${roomId.trim().toUpperCase()}`;
}

/**
 * Generates a cryptographically unique RFC-4122 UUID v4 backend GUID for each room
 */
export function generateRoomGuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex
    .slice(6, 8)
    .join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
}

export function isValidGuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    val.trim()
  );
}

/**
 * Generates a 5x5 Bingo ticket with unique random numbers 1..25
 */
export function generateBingoTicket(): BingoTicket {
  const nums = cryptoShuffle(Array.from({ length: 25 }, (_, i) => i + 1));
  const grid: BingoTicket = [];
  for (let r = 0; r < 5; r++) {
    grid.push(nums.slice(r * 5, r * 5 + 5));
  }
  return grid;
}

const HOUSIE_COLUMN_RANGES: [number, number][] = [
  [1, 10],
  [11, 20],
  [21, 30],
  [31, 40],
  [41, 50],
  [51, 60],
  [61, 70],
  [71, 80],
  [81, 99],
];

/**
 * Generates a mathematically valid 3x9 Housie / Tambola ticket:
 * - 15 numbers total (5 per row, 4 blanks per row)
 * - 1 to 3 numbers per column (never 0)
 * - Column values strictly ascending top-to-bottom within their range
 */
export function generateHousieTicket(): HousieTicket {
  // Retry loop guarantees exact 5-per-row constraint in ~1-2 attempts
  for (let attempt = 0; attempt < 200; attempt++) {
    const colCounts = new Array<number>(9).fill(1);
    let remaining = 6;
    while (remaining > 0) {
      const c = cryptoRandomInt(0, 8);
      if (colCounts[c] < 3) {
        colCounts[c]++;
        remaining--;
      }
    }

    const mask: boolean[][] = [
      new Array(9).fill(false),
      new Array(9).fill(false),
      new Array(9).fill(false),
    ];
    const rowSums = [0, 0, 0];

    // Place 3-count columns first
    for (let c = 0; c < 9; c++) {
      if (colCounts[c] === 3) {
        mask[0][c] = mask[1][c] = mask[2][c] = true;
        rowSums[0]++;
        rowSums[1]++;
        rowSums[2]++;
      }
    }

    // Place 2-count columns in rows with fewest numbers
    const twoCols = cryptoShuffle(
      Array.from({ length: 9 }, (_, c) => c).filter((c) => colCounts[c] === 2)
    );
    for (const c of twoCols) {
      const eligibleRows = cryptoShuffle([0, 1, 2]).sort(
        (a, b) => rowSums[a] - rowSums[b]
      );
      const r1 = eligibleRows[0];
      const r2 = eligibleRows[1];
      mask[r1][c] = true;
      mask[r2][c] = true;
      rowSums[r1]++;
      rowSums[r2]++;
    }

    // Place 1-count columns in rows with < 5 numbers
    const oneCols = cryptoShuffle(
      Array.from({ length: 9 }, (_, c) => c).filter((c) => colCounts[c] === 1)
    );
    for (const c of oneCols) {
      const eligibleRows = cryptoShuffle([0, 1, 2]).filter((r) => rowSums[r] < 5);
      if (eligibleRows.length === 0) break;
      const r = eligibleRows[0];
      mask[r][c] = true;
      rowSums[r]++;
    }

    if (rowSums[0] === 5 && rowSums[1] === 5 && rowSums[2] === 5) {
      const grid: HousieTicket = [
        new Array(9).fill(null),
        new Array(9).fill(null),
        new Array(9).fill(null),
      ];

      for (let c = 0; c < 9; c++) {
        const [minVal, maxVal] = HOUSIE_COLUMN_RANGES[c];
        const colPool: number[] = [];
        for (let v = minVal; v <= maxVal; v++) colPool.push(v);
        const picked = cryptoShuffle(colPool)
          .slice(0, colCounts[c])
          .sort((a, b) => a - b);

        let idx = 0;
        for (let r = 0; r < 3; r++) {
          if (mask[r][c]) {
            grid[r][c] = picked[idx++];
          }
        }
      }

      return grid;
    }
  }

  // Deterministic fallback (guaranteed valid)
  return [
    [3, null, 24, null, 42, null, 65, null, 88],
    [null, 14, null, 35, null, 53, null, 74, 92],
    [9, null, 29, 39, null, 58, 69, null, null],
  ];
}

export function generateTicketForMode(mode: GameMode): GameTicket {
  return mode === 'BINGO_25' ? generateBingoTicket() : generateHousieTicket();
}

export function isTicketValidForMode(ticket: GameTicket, mode: GameMode): boolean {
  if (!Array.isArray(ticket)) return false;
  if (mode === 'BINGO_25') {
    if (ticket.length !== 5) return false;
    const seen = new Set<number>();
    for (const row of ticket) {
      if (!Array.isArray(row) || row.length !== 5) return false;
      for (const cell of row) {
        if (typeof cell !== 'number' || cell < 1 || cell > 25 || seen.has(cell)) {
          return false;
        }
        seen.add(cell);
      }
    }
    return seen.size === 25;
  }

  if (ticket.length !== 3) return false;
  const seen = new Set<number>();
  for (let r = 0; r < 3; r++) {
    const row = ticket[r];
    if (!Array.isArray(row) || row.length !== 9) return false;
    let countInRow = 0;
    for (let c = 0; c < 9; c++) {
      const val = row[c];
      if (val !== null) {
        const [minVal, maxVal] = HOUSIE_COLUMN_RANGES[c];
        if (typeof val !== 'number' || val < minVal || val > maxVal || seen.has(val)) {
          return false;
        }
        seen.add(val);
        countInRow++;
      }
    }
    if (countInRow !== 5) return false;
  }
  return seen.size === 15;
}

export function getTicketNumbers(ticket: GameTicket): number[] {
  const nums: number[] = [];
  for (const row of ticket) {
    for (const val of row) {
      if (typeof val === 'number') nums.push(val);
    }
  }
  return nums;
}

export interface CompletedBingoLine {
  kind: 'horizontal' | 'vertical' | 'diagonal';
  index: number; // row 0..4, col 0..4, or diagonal 0 (main \) / 1 (anti /)
}

export interface PatternEvaluation {
  claimablePatterns: PatternId[];
  boardCompletedPatterns: PatternId[];
  winningCellKeys: Set<string>;
  completedLines: CompletedBingoLine[];
}

export function evaluateBingoPatterns(
  ticket: BingoTicket,
  calledSet: Set<number>,
  daubedSet: Set<number>
): PatternEvaluation {
  const isCalled = (r: number, c: number) => calledSet.has(ticket[r][c]);
  const isDaubedAndCalled = (r: number, c: number) =>
    calledSet.has(ticket[r][c]) && daubedSet.has(ticket[r][c]);

  const claimable = new Set<BingoPatternId>();
  const boardCompleted = new Set<BingoPatternId>();
  const winningCellKeys = new Set<string>();
  const completedLines: CompletedBingoLine[] = [];

  let boardLineCount = 0;
  let daubedLineCount = 0;

  const checkLine = (
    coords: [number, number][],
    pattern: BingoPatternId,
    lineMeta: CompletedBingoLine
  ) => {
    const allBoard = coords.every(([r, c]) => isCalled(r, c));
    const allDaubed = coords.every(([r, c]) => isDaubedAndCalled(r, c));
    if (allBoard) {
      boardCompleted.add(pattern);
      boardLineCount++;
    }
    if (allDaubed) {
      claimable.add(pattern);
      daubedLineCount++;
      completedLines.push(lineMeta);
      coords.forEach(([r, c]) => winningCellKeys.add(`${r}-${c}`));
    }
  };

  // 5 Horizontal Rows
  for (let r = 0; r < 5; r++) {
    checkLine(
      [
        [r, 0],
        [r, 1],
        [r, 2],
        [r, 3],
        [r, 4],
      ],
      'HORIZONTAL_LINE',
      { kind: 'horizontal', index: r }
    );
  }

  // 5 Vertical Columns
  for (let c = 0; c < 5; c++) {
    checkLine(
      [
        [0, c],
        [1, c],
        [2, c],
        [3, c],
        [4, c],
      ],
      'VERTICAL_LINE',
      { kind: 'vertical', index: c }
    );
  }

  // 2 Diagonals
  checkLine(
    [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
    ],
    'DIAGONAL_LINE',
    { kind: 'diagonal', index: 0 }
  );
  checkLine(
    [
      [0, 4],
      [1, 3],
      [2, 2],
      [3, 1],
      [4, 0],
    ],
    'DIAGONAL_LINE',
    { kind: 'diagonal', index: 1 }
  );

  // 5 Straight Lines (B-I-N-G-O)
  if (boardLineCount >= 5) boardCompleted.add('BINGO_FIVE_LINES');
  if (daubedLineCount >= 5) claimable.add('BINGO_FIVE_LINES');

  // Four Corners
  const cornerCoords: [number, number][] = [
    [0, 0],
    [0, 4],
    [4, 0],
    [4, 4],
  ];
  if (cornerCoords.every(([r, c]) => isCalled(r, c))) {
    boardCompleted.add('FOUR_CORNERS');
  }
  if (cornerCoords.every(([r, c]) => isDaubedAndCalled(r, c))) {
    claimable.add('FOUR_CORNERS');
    cornerCoords.forEach(([r, c]) => winningCellKeys.add(`${r}-${c}`));
  }

  // Full House
  const allCoords: [number, number][] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      allCoords.push([r, c]);
    }
  }
  if (allCoords.every(([r, c]) => isCalled(r, c))) {
    boardCompleted.add('FULL_HOUSE');
  }
  if (allCoords.every(([r, c]) => isDaubedAndCalled(r, c))) {
    claimable.add('FULL_HOUSE');
    allCoords.forEach(([r, c]) => winningCellKeys.add(`${r}-${c}`));
  }

  return {
    claimablePatterns: Array.from(claimable),
    boardCompletedPatterns: Array.from(boardCompleted),
    winningCellKeys,
    completedLines,
  };
}

export function evaluateHousiePatterns(
  ticket: HousieTicket,
  calledSet: Set<number>,
  daubedSet: Set<number>
): PatternEvaluation {
  const claimable = new Set<HousiePatternId>();
  const boardCompleted = new Set<HousiePatternId>();
  const winningCellKeys = new Set<string>();

  const allCoords: [number, number][] = [];
  const rowCoords: [number, number][][] = [[], [], []];

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 9; c++) {
      if (ticket[r][c] !== null) {
        allCoords.push([r, c]);
        rowCoords[r].push([r, c]);
      }
    }
  }

  const calledCount = allCoords.filter(([r, c]) =>
    calledSet.has(ticket[r][c] as number)
  ).length;
  const daubedCoords = allCoords.filter(([r, c]) => {
    const n = ticket[r][c] as number;
    return calledSet.has(n) && daubedSet.has(n);
  });

  // Early Five
  if (calledCount >= 5) boardCompleted.add('EARLY_FIVE');
  if (daubedCoords.length >= 5) {
    claimable.add('EARLY_FIVE');
  }

  // Lines
  const linePatterns: HousiePatternId[] = ['TOP_LINE', 'MIDDLE_LINE', 'BOTTOM_LINE'];
  for (let r = 0; r < 3; r++) {
    const coords = rowCoords[r];
    const allBoard = coords.every(([rr, cc]) => calledSet.has(ticket[rr][cc] as number));
    const allDaubed = coords.every(([rr, cc]) => {
      const n = ticket[rr][cc] as number;
      return calledSet.has(n) && daubedSet.has(n);
    });
    if (allBoard) boardCompleted.add(linePatterns[r]);
    if (allDaubed) {
      claimable.add(linePatterns[r]);
      coords.forEach(([rr, cc]) => winningCellKeys.add(`${rr}-${cc}`));
    }
  }

  // Full House
  if (calledCount === 15) boardCompleted.add('FULL_HOUSE');
  if (daubedCoords.length === 15) {
    claimable.add('FULL_HOUSE');
    allCoords.forEach(([rr, cc]) => winningCellKeys.add(`${rr}-${cc}`));
  }

  return {
    claimablePatterns: Array.from(claimable),
    boardCompletedPatterns: Array.from(boardCompleted),
    winningCellKeys,
    completedLines: [],
  };
}

export function verifyWinClaim(
  mode: GameMode,
  ticket: GameTicket,
  pattern: PatternId,
  calledNumbers: number[],
  daubedNumbers: number[]
): boolean {
  const calledSet = new Set(calledNumbers);
  const daubedSet = new Set(daubedNumbers);
  const evaluation =
    mode === 'BINGO_25'
      ? evaluateBingoPatterns(ticket as BingoTicket, calledSet, daubedSet)
      : evaluateHousiePatterns(ticket as HousieTicket, calledSet, daubedSet);

  return evaluation.claimablePatterns.includes(pattern);
}
