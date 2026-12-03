import { useEffect, useMemo, useRef } from 'react';
import { ArrowDown, ArrowUp, Crosshair, Flag, Sparkles, Trophy } from 'lucide-react';
import { PlayerInfo, SnakesLaddersState } from '../types/game';
import { AppThemeId, CustomThemeConfig } from '../types/theme';
import {
  SNAKES_LADDERS_CONFIGS,
  getBoardThemeSetup,
  getSnakeLadderTileCenter,
  getTileNumberAtGrid,
} from '../utils/boardGames';
import { CoinGlyph } from '../utils/coinPacks';

interface SnakesLaddersBoardProps {
  players: PlayerInfo[];
  state: SnakesLaddersState;
  activeTurnPlayerId: string | null;
  myPlayerId: string | null;
  theme: AppThemeId;
  customTheme: CustomThemeConfig | null;
  previewMode?: boolean;
}

const MULTI_TOKEN_OFFSETS: [number, number][] = [
  [-1.9, -1.9],
  [1.9, -1.9],
  [-1.9, 1.9],
  [1.9, 1.9],
];

export function SnakesLaddersBoard({
  players,
  state,
  activeTurnPlayerId,
  myPlayerId,
  theme,
  customTheme,
  previewMode = false,
}: SnakesLaddersBoardProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const setup = useMemo(
    () => getBoardThemeSetup(theme, customTheme),
    [theme, customTheme]
  );

  const diffCfg =
    SNAKES_LADDERS_CONFIGS[state.difficulty ?? 'EASY'] ??
    SNAKES_LADDERS_CONFIGS.EASY;
  const maxTile = state.maxTile || diffCfg.maxTile;
  const totalRows = Math.max(10, Math.round(maxTile / 10));
  const isTallBoard = totalRows > 10;

  const ladderFromSet = useMemo(
    () => new Set(diffCfg.ladders.map((l) => l.from)),
    [diffCfg.ladders]
  );
  const snakeFromSet = useMemo(
    () => new Set(diffCfg.snakes.map((s) => s.from)),
    [diffCfg.snakes]
  );

  const cells = useMemo(() => {
    const arr: { row: number; col: number; tile: number }[] = [];
    for (let row = 0; row < totalRows; row++) {
      for (let col = 0; col < 10; col++) {
        arr.push({ row, col, tile: getTileNumberAtGrid(row, col, totalRows) });
      }
    }
    return arr;
  }, [totalRows]);

  const ladderGeometries = useMemo(() => {
    return diffCfg.ladders.map((ladder) => {
      const p1 = getSnakeLadderTileCenter(ladder.from, maxTile);
      const p2 = getSnakeLadderTileCenter(ladder.to, maxTile);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = (-dy / dist) * 1.45;
      const ny = (dx / dist) * 1.45;
      const rungCount = Math.max(4, Math.floor(dist / 3.8));
      const rungs: { x1: number; y1: number; x2: number; y2: number }[] = [];
      for (let i = 1; i < rungCount; i++) {
        const t = i / rungCount;
        const cx = p1.x + dx * t;
        const cy = p1.y + dy * t;
        rungs.push({
          x1: cx - nx,
          y1: cy - ny,
          x2: cx + nx,
          y2: cy + ny,
        });
      }
      return {
        key: `${ladder.from}-${ladder.to}`,
        railA: { x1: p1.x - nx, y1: p1.y - ny, x2: p2.x - nx, y2: p2.y - ny },
        railB: { x1: p1.x + nx, y1: p1.y + ny, x2: p2.x + nx, y2: p2.y + ny },
        rungs,
      };
    });
  }, [diffCfg.ladders, maxTile]);

  const snakeGeometries = useMemo(() => {
    return diffCfg.snakes.map((snake, idx) => {
      const head = getSnakeLadderTileCenter(snake.from, maxTile);
      const tail = getSnakeLadderTileCenter(snake.to, maxTile);
      const dx = tail.x - head.x;
      const dy = tail.y - head.y;
      const dist = Math.hypot(dx, dy) || 1;
      const sign = idx % 2 === 0 ? 1 : -1;
      const wave = Math.min(7.5, Math.max(4, dist * 0.16)) * sign;
      const nx = (-dy / dist) * wave;
      const ny = (dx / dist) * wave;

      const c1x = head.x + dx * 0.25 + nx;
      const c1y = head.y + dy * 0.25 + ny;
      const mx = head.x + dx * 0.5;
      const my = head.y + dy * 0.5;
      const c2x = head.x + dx * 0.75 - nx;
      const c2y = head.y + dy * 0.75 - ny;

      const d = `M ${head.x} ${head.y} Q ${c1x} ${c1y} ${mx} ${my} Q ${c2x} ${c2y} ${tail.x} ${tail.y}`;
      return {
        key: `${snake.from}-${snake.to}`,
        head,
        tail,
        d,
      };
    });
  }, [diffCfg.snakes, maxTile]);

  const playersAtStart = useMemo(() => {
    if (previewMode) return [];
    return players.filter((p) => (state.positions[p.id] ?? 0) === 0);
  }, [players, previewMode, state.positions]);

  const tokenPlacements = useMemo(() => {
    const sourcePlayers = previewMode
      ? players.slice(0, 4).map((p, idx) => ({
          player: p,
          pos: [1, Math.round(maxTile * 0.18), Math.round(maxTile * 0.42), Math.round(maxTile * 0.74)][idx % 4],
        }))
      : players
          .map((p) => ({ player: p, pos: state.positions[p.id] ?? 0 }))
          .filter((entry) => entry.pos >= 1);

    const byTile = new Map<number, typeof sourcePlayers>();
    sourcePlayers.forEach((entry) => {
      const group = byTile.get(entry.pos) ?? [];
      group.push(entry);
      byTile.set(entry.pos, group);
    });

    const placed: {
      player: PlayerInfo;
      pos: number;
      xPct: number;
      yPct: number;
      seatIdx: number;
    }[] = [];

    const totalSvgHeight = totalRows * 10;

    byTile.forEach((group, tile) => {
      const center = getSnakeLadderTileCenter(tile, maxTile);
      group.forEach((entry, idxInGroup) => {
        const [ox, oy] =
          group.length === 1
            ? [0, 0]
            : MULTI_TOKEN_OFFSETS[idxInGroup % MULTI_TOKEN_OFFSETS.length];
        const seatIdx =
          state.seatByPlayerId[entry.player.id] ??
          Math.max(0, players.findIndex((p) => p.id === entry.player.id)) % 4;
        placed.push({
          player: entry.player,
          pos: entry.pos,
          xPct: center.x + ox,
          yPct: ((center.y + oy) / totalSvgHeight) * 100,
          seatIdx,
        });
      });
    });

    return placed;
  }, [maxTile, players, previewMode, state.positions, state.seatByPlayerId, totalRows]);

  const scrollToTile = (tile: number, behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el) return;
    const clamped = Math.max(1, Math.min(maxTile, tile));
    const center = getSnakeLadderTileCenter(clamped, maxTile);
    const totalSvgHeight = totalRows * 10;
    const yRatio = center.y / totalSvgHeight;
    const targetTop = Math.max(
      0,
      yRatio * el.scrollHeight - el.clientHeight / 2
    );
    el.scrollTo({ top: targetTop, behavior });
  };

  // Auto-scroll tall boards (Medium 200 / Hard 500) to follow the last mover or active player
  const focusActorId =
    state.lastActorId || activeTurnPlayerId || myPlayerId || players[0]?.id;
  const focusPos = focusActorId ? state.positions[focusActorId] ?? 1 : 1;

  useEffect(() => {
    if (!isTallBoard) return;
    const targetTile = previewMode ? 1 : Math.max(1, focusPos);
    const timer = setTimeout(() => {
      scrollToTile(targetTile, previewMode ? 'auto' : 'smooth');
    }, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTallBoard, maxTile, previewMode, focusPos]);

  return (
    <div className="space-y-2.5">
      {/* Navigation controls for 200 / 500 boards */}
      {isTallBoard && (
        <div className="mx-auto flex max-w-[540px] flex-wrap items-center justify-between gap-2 text-xs">
          <span className="theme-accent-box rounded-xl px-2.5 py-1 font-bold">
            {diffCfg.label} · {maxTile} Tiles
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollToTile(1)}
              className="theme-panel inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold hover:opacity-85"
            >
              <ArrowDown className="h-3 w-3" />
              <span>Start</span>
            </button>
            {!previewMode && (
              <button
                type="button"
                onClick={() =>
                  scrollToTile(
                    Math.max(
                      1,
                      state.positions[activeTurnPlayerId || myPlayerId || ''] ?? 1
                    )
                  )
                }
                className="theme-panel inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold hover:opacity-85"
              >
                <Crosshair className="h-3 w-3 theme-accent-text" />
                <span>Turn</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollToTile(maxTile)}
              className="theme-panel inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold hover:opacity-85"
            >
              <ArrowUp className="h-3 w-3" />
              <span>Tile {maxTile}</span>
            </button>
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        className={`relative mx-auto w-full max-w-[540px] rounded-2xl border-2 shadow-2xl select-none ${
          isTallBoard
            ? previewMode
              ? 'max-h-[320px] overflow-y-auto'
              : 'max-h-[430px] sm:max-h-[520px] overflow-y-auto'
            : 'aspect-square overflow-hidden'
        }`}
        style={{
          backgroundColor: setup.boardBg,
          borderColor: setup.boardBorder,
        }}
      >
        <div
          className="relative w-full"
          style={{ aspectRatio: `10 / ${totalRows}` }}
        >
          {/* 10 x totalRows Board Grid */}
          <div
            className="grid h-full w-full grid-cols-10"
            style={{
              gridTemplateRows: `repeat(${totalRows}, minmax(0, 1fr))`,
            }}
          >
            {cells.map(({ tile }) => {
              const isLadderBase = ladderFromSet.has(tile);
              const isSnakeHead = snakeFromSet.has(tile);
              const isGoal = tile === maxTile;
              const isStart = tile === 1;
              const isAlt =
                (Math.floor((tile - 1) / 10) + ((tile - 1) % 10)) % 2 === 0;

              return (
                <div
                  key={tile}
                  className="relative flex flex-col justify-between border p-0.5 sm:p-1"
                  style={{
                    backgroundColor:
                      isGoal || isStart || isLadderBase
                        ? setup.tileAccentBg
                        : isAlt
                        ? setup.tileEvenBg
                        : setup.tileOddBg,
                    borderColor: setup.tileBorder,
                    color: setup.tileText,
                  }}
                >
                  <span
                    className={`font-mono font-bold leading-none opacity-85 ${
                      maxTile >= 500
                        ? 'text-[8px] sm:text-[10px]'
                        : 'text-[9px] sm:text-[11px]'
                    }`}
                  >
                    {tile}
                  </span>

                  {isGoal && (
                    <Trophy
                      className="h-3 w-3 sm:h-4 sm:w-4 self-end opacity-95"
                      style={{ color: setup.ladderRail }}
                    />
                  )}
                  {isStart && (
                    <Flag
                      className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 self-end opacity-85"
                      style={{ color: setup.ladderRail }}
                    />
                  )}
                  {isLadderBase && !isGoal && !isStart && (
                    <Sparkles
                      className="h-2.5 w-2.5 self-end opacity-65"
                      style={{ color: setup.ladderRail }}
                    />
                  )}
                  {isSnakeHead && (
                    <span
                      className="h-1.5 w-1.5 rounded-full self-end opacity-75"
                      style={{ backgroundColor: setup.snakeHead }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* SVG Ladders & Snakes Layer */}
          <svg
            viewBox={`0 0 100 ${totalRows * 10}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {ladderGeometries.map((lad) => (
              <g key={lad.key} opacity={0.92}>
                {lad.rungs.map((r, rIdx) => (
                  <line
                    key={rIdx}
                    x1={r.x1}
                    y1={r.y1}
                    x2={r.x2}
                    y2={r.y2}
                    stroke={setup.ladderRung}
                    strokeWidth={0.75}
                    strokeLinecap="round"
                  />
                ))}
                <line
                  x1={lad.railA.x1}
                  y1={lad.railA.y1}
                  x2={lad.railA.x2}
                  y2={lad.railA.y2}
                  stroke={setup.ladderRail}
                  strokeWidth={0.95}
                  strokeLinecap="round"
                />
                <line
                  x1={lad.railB.x1}
                  y1={lad.railB.y1}
                  x2={lad.railB.x2}
                  y2={lad.railB.y2}
                  stroke={setup.ladderRail}
                  strokeWidth={0.95}
                  strokeLinecap="round"
                />
              </g>
            ))}

            {snakeGeometries.map((snk) => (
              <g key={snk.key} opacity={0.9}>
                <path
                  d={snk.d}
                  fill="none"
                  stroke={setup.snakeBody}
                  strokeWidth={1.85}
                  strokeLinecap="round"
                />
                <path
                  d={snk.d}
                  fill="none"
                  stroke={setup.snakeStripe}
                  strokeWidth={0.7}
                  strokeDasharray="1.4 1.6"
                  strokeLinecap="round"
                />
                <circle
                  cx={snk.head.x}
                  cy={snk.head.y}
                  r={1.75}
                  fill={setup.snakeHead}
                />
                <circle cx={snk.head.x - 0.55} cy={snk.head.y - 0.4} r={0.38} fill="#FFFFFF" />
                <circle cx={snk.head.x + 0.55} cy={snk.head.y - 0.4} r={0.38} fill="#FFFFFF" />
              </g>
            ))}
          </svg>

          {/* Animated Player Coins */}
          <div className="pointer-events-none absolute inset-0">
            {tokenPlacements.map(({ player, xPct, yPct, seatIdx }) => {
              const seat = setup.seats[seatIdx % 4];
              const isActiveTurn = activeTurnPlayerId === player.id;
              const isMe = myPlayerId === player.id;

              return (
                <div
                  key={player.id}
                  title={`${player.name} · Tile ${state.positions[player.id] ?? 0}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-out"
                  style={{ left: `${xPct}%`, top: `${yPct}%`, zIndex: isActiveTurn ? 20 : 10 }}
                >
                  <div
                    className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full border-2 shadow-lg ${
                      isActiveTurn ? 'ring-2 ring-white scale-110' : ''
                    }`}
                    style={{
                      backgroundColor: seat.fill,
                      borderColor: isMe ? '#FFFFFF' : seat.border,
                      color: seat.text,
                    }}
                  >
                    <CoinGlyph
                      packId={player.coinPack}
                      slotIndex={seatIdx}
                      fallbackText={player.name.slice(0, 2).toUpperCase()}
                      iconClassName="h-3.5 w-3.5"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Players waiting at Start Line (Tile 0) */}
      {!previewMode && playersAtStart.length > 0 && (
        <div className="theme-panel mx-auto flex max-w-[540px] flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs">
          <span className="font-semibold theme-text-muted">At Start Line:</span>
          <div className="flex flex-wrap items-center gap-2">
            {playersAtStart.map((p) => {
              const seatIdx =
                state.seatByPlayerId[p.id] ??
                Math.max(0, players.findIndex((pl) => pl.id === p.id)) % 4;
              const seat = setup.seats[seatIdx % 4];
              return (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold"
                  style={{
                    backgroundColor: seat.softBg,
                    borderColor: seat.fill,
                  }}
                >
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full"
                    style={{ backgroundColor: seat.fill, color: seat.text }}
                  >
                    <CoinGlyph
                      packId={p.coinPack}
                      slotIndex={seatIdx}
                      fallbackText={p.name.slice(0, 1).toUpperCase()}
                      iconClassName="h-2.5 w-2.5"
                      textClassName="text-[8px] font-extrabold leading-none"
                    />
                  </span>
                  <span className="theme-text">{p.name}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
