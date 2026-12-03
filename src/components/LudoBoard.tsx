import { useMemo } from 'react';
import { Crown, Star } from 'lucide-react';
import { CoinIconPackId, LudoState, PlayerInfo } from '../types/game';
import { AppThemeId, CustomThemeConfig } from '../types/theme';
import {
  LUDO_HOME_STRETCH_COORDS,
  LUDO_MAIN_TRACK,
  LUDO_SEAT_START_TRACK_INDEX,
  LUDO_STAR_TRACK_INDICES,
  getBoardThemeSetup,
  getLudoTokenBoardCoord,
  getValidLudoTokenIndices,
} from '../utils/boardGames';
import { CoinGlyph } from '../utils/coinPacks';

interface LudoBoardProps {
  players: PlayerInfo[];
  state: LudoState;
  activeTurnPlayerId: string | null;
  myPlayerId: string | null;
  theme: AppThemeId;
  customTheme: CustomThemeConfig | null;
  previewMode?: boolean;
  onMoveToken?: (tokenIndex: number) => void;
}

const TOKEN_STACK_OFFSETS: [number, number][] = [
  [-1.25, -1.25],
  [1.25, -1.25],
  [-1.25, 1.25],
  [1.25, 1.25],
];

const YARD_BOXES: { seatIdx: number; left: string; top: string }[] = [
  { seatIdx: 0, left: '0%', top: '60%' },
  { seatIdx: 1, left: '0%', top: '0%' },
  { seatIdx: 2, left: '60%', top: '0%' },
  { seatIdx: 3, left: '60%', top: '60%' },
];

export function LudoBoard({
  players,
  state,
  activeTurnPlayerId,
  myPlayerId,
  theme,
  customTheme,
  previewMode = false,
  onMoveToken,
}: LudoBoardProps) {
  const setup = useMemo(
    () => getBoardThemeSetup(theme, customTheme),
    [theme, customTheme]
  );

  const playerBySeat = useMemo(() => {
    const map = new Map<number, PlayerInfo>();
    players.forEach((p, idx) => {
      const seat = state.seatByPlayerId[p.id] ?? idx % 4;
      map.set(seat, p);
    });
    return map;
  }, [players, state.seatByPlayerId]);

  const validMyTokens = useMemo(() => {
    if (
      previewMode ||
      !myPlayerId ||
      activeTurnPlayerId !== myPlayerId ||
      state.pendingRoll === null
    ) {
      return new Set<number>();
    }
    const myTokens = state.tokens[myPlayerId] ?? [-1, -1, -1, -1];
    return new Set(getValidLudoTokenIndices(myTokens, state.pendingRoll));
  }, [activeTurnPlayerId, myPlayerId, previewMode, state.pendingRoll, state.tokens]);

  const placedTokens = useMemo(() => {
    const entries: {
      key: string;
      playerId: string;
      playerName: string;
      coinPack?: CoinIconPackId;
      seatIdx: number;
      tokenIndex: number;
      progress: number;
      row: number;
      col: number;
      isMine: boolean;
      isClickable: boolean;
    }[] = [];

    if (previewMode) {
      [0, 1, 2, 3].forEach((seatIdx) => {
        const seatPlayer = playerBySeat.get(seatIdx);
        for (let t = 0; t < 4; t++) {
          const [row, col] = getLudoTokenBoardCoord(seatIdx, -1, t);
          entries.push({
            key: `preview-${seatIdx}-${t}`,
            playerId: seatPlayer?.id ?? `seat-${seatIdx}`,
            playerName: seatPlayer?.name ?? setup.seats[seatIdx].label,
            coinPack: seatPlayer?.coinPack,
            seatIdx,
            tokenIndex: t,
            progress: -1,
            row,
            col,
            isMine: false,
            isClickable: false,
          });
        }
      });
    } else {
      players.forEach((p, idx) => {
        const seatIdx = state.seatByPlayerId[p.id] ?? idx % 4;
        const pTokens = state.tokens[p.id] ?? [-1, -1, -1, -1];
        pTokens.forEach((progress, tokenIndex) => {
          const [row, col] = getLudoTokenBoardCoord(seatIdx, progress, tokenIndex);
          const isMine = p.id === myPlayerId;
          entries.push({
            key: `${p.id}-${tokenIndex}`,
            playerId: p.id,
            playerName: p.name,
            coinPack: p.coinPack,
            seatIdx,
            tokenIndex,
            progress,
            row,
            col,
            isMine,
            isClickable: isMine && validMyTokens.has(tokenIndex),
          });
        });
      });
    }

    const byCoord = new Map<string, typeof entries>();
    entries.forEach((e) => {
      const k = `${e.row.toFixed(1)}-${e.col.toFixed(1)}`;
      const list = byCoord.get(k) ?? [];
      list.push(e);
      byCoord.set(k, list);
    });

    return entries.map((e) => {
      const k = `${e.row.toFixed(1)}-${e.col.toFixed(1)}`;
      const group = byCoord.get(k) ?? [e];
      const idxInGroup = group.indexOf(e);
      const [ox, oy] =
        group.length <= 1
          ? [0, 0]
          : TOKEN_STACK_OFFSETS[idxInGroup % TOKEN_STACK_OFFSETS.length];
      return {
        ...e,
        xPct: ((e.col + 0.5) / 15) * 100 + ox,
        yPct: ((e.row + 0.5) / 15) * 100 + oy,
      };
    });
  }, [
    myPlayerId,
    playerBySeat,
    players,
    previewMode,
    setup.seats,
    state.seatByPlayerId,
    state.tokens,
    validMyTokens,
  ]);

  const cellSizePct = 100 / 15;

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden rounded-2xl border-2 shadow-2xl select-none"
      style={{
        backgroundColor: setup.boardBg,
        borderColor: setup.boardBorder,
      }}
    >
      {/* 4 Corner Home Yards */}
      {YARD_BOXES.map(({ seatIdx, left, top }) => {
        const seat = setup.seats[seatIdx];
        const occupant = playerBySeat.get(seatIdx);
        const isOccupantTurn = Boolean(
          occupant && activeTurnPlayerId === occupant.id
        );

        return (
          <div
            key={seatIdx}
            className="absolute flex flex-col items-center justify-center border p-2 sm:p-3"
            style={{
              left,
              top,
              width: '40%',
              height: '40%',
              backgroundColor: seat.homeTint,
              borderColor: setup.tileBorder,
            }}
          >
            <div
              className={`h-full w-full rounded-2xl border-2 flex flex-col justify-between p-1.5 sm:p-2 ${
                isOccupantTurn ? 'ring-2 ring-white/90' : ''
              }`}
              style={{
                backgroundColor: setup.tileEvenBg,
                borderColor: seat.fill,
              }}
            >
              <div className="flex items-center justify-between gap-1 px-0.5">
                <span
                  className="truncate text-[9px] sm:text-[11px] font-extrabold"
                  style={{ color: setup.tileText }}
                >
                  {occupant ? occupant.name : seat.label}
                </span>
                {occupant && (
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: seat.fill }}
                  />
                )}
              </div>

              {/* 4 Yard Slots */}
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1.5 sm:p-2.5 flex-1 place-items-center">
                {[0, 1, 2, 3].map((slot) => (
                  <span
                    key={slot}
                    className="h-4 w-4 sm:h-6 sm:w-6 rounded-full border-2 opacity-45"
                    style={{
                      backgroundColor: seat.softBg,
                      borderColor: seat.fill,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        );
      })}

      {/* 52 Main Track Cells */}
      {LUDO_MAIN_TRACK.map(([row, col], trackIdx) => {
        const startSeatIdx = LUDO_SEAT_START_TRACK_INDEX.indexOf(
          trackIdx as (typeof LUDO_SEAT_START_TRACK_INDEX)[number]
        );
        const isStartCell = startSeatIdx !== -1;
        const isStarCell = LUDO_STAR_TRACK_INDICES.has(trackIdx);

        return (
          <div
            key={`track-${trackIdx}`}
            className="absolute flex items-center justify-center border"
            style={{
              left: `${col * cellSizePct}%`,
              top: `${row * cellSizePct}%`,
              width: `${cellSizePct}%`,
              height: `${cellSizePct}%`,
              backgroundColor: isStartCell
                ? setup.seats[startSeatIdx].fill
                : isStarCell
                ? setup.safeStarBg
                : trackIdx % 2 === 0
                ? setup.tileEvenBg
                : setup.tileOddBg,
              borderColor: setup.tileBorder,
            }}
          >
            {isStartCell && (
              <Star
                className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 fill-current"
                style={{ color: setup.seats[startSeatIdx].text }}
              />
            )}
            {isStarCell && (
              <Star
                className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5"
                style={{ color: setup.safeStarColor }}
              />
            )}
          </div>
        );
      })}

      {/* 4 Colored Home Stretches (5 cells each) */}
      {[0, 1, 2, 3].map((seatIdx) =>
        LUDO_HOME_STRETCH_COORDS[seatIdx].map(([row, col], stepIdx) => (
          <div
            key={`stretch-${seatIdx}-${stepIdx}`}
            className="absolute border"
            style={{
              left: `${col * cellSizePct}%`,
              top: `${row * cellSizePct}%`,
              width: `${cellSizePct}%`,
              height: `${cellSizePct}%`,
              backgroundColor: setup.seats[seatIdx].fill,
              borderColor: setup.tileBorder,
              opacity: 0.85,
            }}
          />
        ))
      )}

      {/* Center Home Finish Zone (3x3 cells at 40%..60%) */}
      <div
        className="absolute border overflow-hidden"
        style={{
          left: '40%',
          top: '40%',
          width: '20%',
          height: '20%',
          borderColor: setup.boardBorder,
        }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <polygon points="0,100 100,100 50,50" fill={setup.seats[0].fill} stroke={setup.tileBorder} strokeWidth="2" />
          <polygon points="0,0 0,100 50,50" fill={setup.seats[1].fill} stroke={setup.tileBorder} strokeWidth="2" />
          <polygon points="0,0 100,0 50,50" fill={setup.seats[2].fill} stroke={setup.tileBorder} strokeWidth="2" />
          <polygon points="100,0 100,100 50,50" fill={setup.seats[3].fill} stroke={setup.tileBorder} strokeWidth="2" />
          <circle cx="50" cy="50" r="14" fill={setup.boardBg} stroke={setup.boardBorder} strokeWidth="2" />
        </svg>
        <Crown
          className="pointer-events-none absolute left-1/2 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-x-1/2 -translate-y-1/2"
          style={{ color: setup.ladderRail }}
        />
      </div>

      {/* Tokens Layer */}
      {placedTokens.map((tok) => {
        const seat = setup.seats[tok.seatIdx % 4];
        return (
          <button
            key={tok.key}
            type="button"
            disabled={!tok.isClickable}
            onClick={() => tok.isClickable && onMoveToken?.(tok.tokenIndex)}
            aria-label={`${tok.playerName} Token ${tok.tokenIndex + 1}`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full transition-all duration-300 ${
              tok.isClickable
                ? 'h-7 w-7 sm:h-9 sm:w-9 cursor-pointer z-30 ring-4 ring-white animate-pulse scale-110'
                : 'h-4 w-4 sm:h-6 sm:w-6 pointer-events-none z-10'
            }`}
            style={{
              left: `${tok.xPct}%`,
              top: `${tok.yPct}%`,
              backgroundColor: seat.fill,
              border: `2px solid ${tok.isMine ? '#FFFFFF' : seat.border}`,
              color: seat.text,
              boxShadow: tok.isClickable
                ? '0 0 18px rgba(255,255,255,0.85)'
                : '0 2px 6px rgba(0,0,0,0.45)',
            }}
          >
            <CoinGlyph
              packId={tok.coinPack}
              slotIndex={tok.tokenIndex}
              fallbackText={String(tok.tokenIndex + 1)}
              iconClassName={tok.isClickable ? 'h-3.5 w-3.5 sm:h-4 sm:w-4' : 'h-2.5 w-2.5 sm:h-3.5 sm:w-3.5'}
              textClassName="font-mono text-[8px] sm:text-[10px] font-extrabold leading-none"
            />
          </button>
        );
      })}
    </div>
  );
}
