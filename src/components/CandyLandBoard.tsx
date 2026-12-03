import { useMemo } from 'react';
import { Flag, Rainbow } from 'lucide-react';
import { CandyLandState, PlayerInfo } from '../types/game';
import { AppThemeId, CustomThemeConfig } from '../types/theme';
import {
  CANDY_LAND_LANDMARKS,
  CANDY_LAND_LICORICE_TILES,
  CANDY_LAND_SHORTCUTS,
  CANDY_LAND_TOTAL_TILES,
  getBoardThemeSetup,
  getCandyTileAtGrid,
  getCandyTileColor,
  getCandyTileCoord,
} from '../utils/boardGames';
import { CoinGlyph } from '../utils/coinPacks';
import {
  CandyCastleSvg,
  CandyLandmarkIllustration,
  LicoriceSwirlSvg,
} from './CandyArtwork';

interface CandyLandBoardProps {
  players: PlayerInfo[];
  state: CandyLandState;
  activeTurnPlayerId: string | null;
  myPlayerId: string | null;
  theme: AppThemeId;
  customTheme: CustomThemeConfig | null;
  previewMode?: boolean;
}

const MULTI_TOKEN_OFFSETS: [number, number][] = [
  [-2.3, -2.1],
  [2.3, -2.1],
  [-2.3, 2.1],
  [2.3, 2.1],
];

export function CandyLandBoard({
  players,
  state,
  activeTurnPlayerId,
  myPlayerId,
  theme,
  customTheme,
  previewMode = false,
}: CandyLandBoardProps) {
  const setup = useMemo(
    () => getBoardThemeSetup(theme, customTheme),
    [theme, customTheme]
  );

  const cells = useMemo(() => {
    const arr: { row: number; col: number; tile: number }[] = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        arr.push({ row, col, tile: getCandyTileAtGrid(row, col) });
      }
    }
    return arr;
  }, []);

  const landmarkByTile = useMemo(() => {
    const map = new Map<number, (typeof CANDY_LAND_LANDMARKS)[number]>();
    CANDY_LAND_LANDMARKS.forEach((l) => map.set(l.tile, l));
    return map;
  }, []);

  const shortcutByStart = useMemo(() => {
    const map = new Map<number, (typeof CANDY_LAND_SHORTCUTS)[number]>();
    CANDY_LAND_SHORTCUTS.forEach((s) => map.set(s.from, s));
    return map;
  }, []);

  const roadPathD = useMemo(() => {
    const parts: string[] = [];
    for (let tile = 1; tile <= CANDY_LAND_TOTAL_TILES; tile++) {
      const [row, col] = getCandyTileCoord(tile);
      const x = col * 12.5 + 6.25;
      const y = row * 12.5 + 6.25;
      parts.push(`${tile === 1 ? 'M' : 'L'} ${x} ${y}`);
    }
    return parts.join(' ');
  }, []);

  const shortcutArcs = useMemo(() => {
    return CANDY_LAND_SHORTCUTS.map((sc, idx) => {
      const [r1, c1] = getCandyTileCoord(sc.from);
      const [r2, c2] = getCandyTileCoord(sc.to);
      const x1 = c1 * 12.5 + 6.25;
      const y1 = r1 * 12.5 + 6.25;
      const x2 = c2 * 12.5 + 6.25;
      const y2 = r2 * 12.5 + 6.25;
      const mx = (x1 + x2) / 2 + (idx % 2 === 0 ? -14 : 14);
      const my = (y1 + y2) / 2 - 9;
      return {
        key: `${sc.from}-${sc.to}`,
        label: sc.label,
        d: `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`,
        x1,
        y1,
        x2,
        y2,
      };
    });
  }, []);

  const playersAtStart = useMemo(() => {
    if (previewMode) return [];
    return players.filter((p) => (state.positions[p.id] ?? 0) === 0);
  }, [players, previewMode, state.positions]);

  const tokenPlacements = useMemo(() => {
    const sourcePlayers = previewMode
      ? players.slice(0, 4).map((p, idx) => ({
          player: p,
          pos: [1, 14, 29, 46][idx % 4],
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

    byTile.forEach((group, tile) => {
      const [row, col] = getCandyTileCoord(tile);
      const cx = col * 12.5 + 6.25;
      const cy = row * 12.5 + 6.25;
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
          xPct: cx + ox,
          yPct: cy + oy,
          seatIdx,
        });
      });
    });

    return placed;
  }, [players, previewMode, state.positions, state.seatByPlayerId]);

  const palette = setup.candyPalette;
  const lastActorPos =
    !previewMode && state.lastActorId ? state.positions[state.lastActorId] ?? 0 : 0;

  return (
    <div className="space-y-3">
      <div
        className="relative mx-auto aspect-square w-full max-w-[556px] overflow-hidden rounded-3xl border-2 shadow-2xl select-none"
        style={{
          backgroundColor: setup.boardBg,
          borderColor: setup.boardBorder,
        }}
      >
        {/* Illustrated Sugar Kingdom Scenery & Smooth Winding Biscuit Road */}
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="candyBgGlow" cx="50%" cy="14%" r="72%">
              <stop offset="0%" stopColor={palette.castleBg} stopOpacity="0.22" />
              <stop offset="48%" stopColor={palette.rainbowStart} stopOpacity="0.1" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="candyRoadRim" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.48" />
              <stop offset="50%" stopColor="#FBCFE8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.48" />
            </linearGradient>
          </defs>

          {/* Soft Kingdom Aura */}
          <rect width="100" height="100" fill="url(#candyBgGlow)" />

          {/* Rolling Frosted Hills Scenery */}
          <path
            d="M0 84 Q24 72 52 82 T100 76 L100 100 L0 100 Z"
            fill={palette.rainbowStart}
            opacity="0.12"
          />
          <path
            d="M0 18 Q28 8 56 17 T100 11 L100 0 L0 0 Z"
            fill={palette.rainbowEnd}
            opacity="0.11"
          />

          {/* Winding Waffle-Cream Roadbed Under Tiles */}
          <path
            d={roadPathD}
            fill="none"
            stroke="url(#candyRoadRim)"
            strokeWidth={7.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={roadPathD}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={4.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* 8x8 Sculpted 3D Candy Stepping Stones */}
        <div className="relative z-10 grid h-full w-full grid-cols-8 grid-rows-8 p-1 sm:p-1.5">
          {cells.map(({ tile }) => {
            const colorId = getCandyTileColor(tile);
            const tileStyle = palette.pathColors[colorId];
            const landmark = landmarkByTile.get(tile);
            const licoriceName = CANDY_LAND_LICORICE_TILES[tile];
            const shortcut = shortcutByStart.get(tile);
            const isCastle = tile === CANDY_LAND_TOTAL_TILES;
            const isStart = tile === 1;
            const isLastLanding = lastActorPos === tile;

            return (
              <div key={tile} className="p-[2.5px] sm:p-[3.5px]">
                <div
                  title={
                    isCastle
                      ? 'Candy Castle (Finish — Tile 64)'
                      : landmark
                      ? `${landmark.label} (Tile ${tile})`
                      : licoriceName
                      ? `${licoriceName} (Skip Next Turn)`
                      : shortcut
                      ? `${shortcut.label} Shortcut (${shortcut.from} → ${shortcut.to})`
                      : `Tile ${tile}`
                  }
                  className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-b-[3px] p-1 sm:p-1.5 transition-transform ${
                    isLastLanding ? 'ring-2 ring-white scale-[1.03]' : ''
                  }`}
                  style={{
                    backgroundColor: isCastle
                      ? palette.castleBg
                      : licoriceName
                      ? palette.licoriceBg
                      : tileStyle.fill,
                    borderColor: isCastle
                      ? palette.castleBorder
                      : licoriceName
                      ? '#FB7185'
                      : tileStyle.border,
                    color: isCastle
                      ? palette.castleText
                      : licoriceName
                      ? palette.licoriceText
                      : tileStyle.text,
                    boxShadow: isCastle
                      ? `0 0 14px ${palette.castleBorder}`
                      : 'inset 0 2px 0 rgba(255,255,255,0.34), 0 2px 4px rgba(0,0,0,0.22)',
                  }}
                >
                  {/* Top Glaze Highlight & Number */}
                  <div className="flex items-start justify-between gap-0.5 leading-none">
                    <span className="font-mono text-[9px] sm:text-[11px] font-extrabold tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]">
                      {tile}
                    </span>
                    {isCastle ? (
                      <span className="text-[7px] sm:text-[8px] font-extrabold uppercase tracking-tight opacity-90">
                        Win
                      </span>
                    ) : isStart ? (
                      <span className="text-[7px] sm:text-[8px] font-extrabold uppercase tracking-tight opacity-90">
                        Go
                      </span>
                    ) : licoriceName ? (
                      <span className="text-[7px] sm:text-[8px] font-extrabold uppercase tracking-tight text-rose-300">
                        Skip
                      </span>
                    ) : shortcut ? (
                      <span className="font-mono text-[7px] sm:text-[8px] font-extrabold opacity-95">
                        →{shortcut.to}
                      </span>
                    ) : null}
                  </div>

                  {/* Center / Bottom Treat Illustration */}
                  <div className="flex items-end justify-end leading-none">
                    {isCastle ? (
                      <CandyCastleSvg className="h-5 w-5 sm:h-7 sm:w-7 drop-shadow" />
                    ) : landmark ? (
                      <CandyLandmarkIllustration
                        id={landmark.id}
                        className="h-4 w-4 sm:h-6 sm:w-6 drop-shadow"
                      />
                    ) : licoriceName ? (
                      <LicoriceSwirlSvg className="h-4 w-4 sm:h-5 sm:w-5" />
                    ) : shortcut ? (
                      <Rainbow className="h-3.5 w-3.5 sm:h-4 sm:w-4 drop-shadow" />
                    ) : isStart ? (
                      <Flag className="h-3 w-3 sm:h-3.5 sm:w-3.5 opacity-95" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-white/45"
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Multi-Band Rainbow Shortcut Bridges Overlay */}
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          aria-hidden="true"
        >
          {shortcutArcs.map((arc) => (
            <g key={arc.key}>
              {/* Outer White Cloud Glow */}
              <path
                d={arc.d}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={3.6}
                strokeLinecap="round"
                opacity={0.42}
              />
              {/* Stacked Rainbow Stripes */}
              <path
                d={arc.d}
                fill="none"
                stroke="#F43F5E"
                strokeWidth={2.4}
                strokeLinecap="round"
                opacity={0.85}
              />
              <path
                d={arc.d}
                fill="none"
                stroke="#FACC15"
                strokeWidth={1.6}
                strokeLinecap="round"
                opacity={0.92}
              />
              <path
                d={arc.d}
                fill="none"
                stroke="#38BDF8"
                strokeWidth={0.85}
                strokeLinecap="round"
                opacity={0.95}
              />
              {/* Cloud Puffs at Bridge Anchors */}
              <circle cx={arc.x1} cy={arc.y1} r={2.2} fill="#FFFFFF" opacity={0.9} />
              <circle cx={arc.x2} cy={arc.y2} r={2.2} fill="#FFFFFF" opacity={0.9} />
              <circle cx={arc.x2} cy={arc.y2} r={1.1} fill={palette.rainbowEnd} />
            </g>
          ))}
        </svg>

        {/* Animated Player Coins */}
        <div className="pointer-events-none absolute inset-0 z-30">
          {tokenPlacements.map(({ player, xPct, yPct, seatIdx }) => {
            const seat = setup.seats[seatIdx % 4];
            const isActiveTurn = activeTurnPlayerId === player.id;
            const isMe = myPlayerId === player.id;
            const isStuck = Boolean(state.skipNextTurn?.[player.id]);

            return (
              <div
                key={player.id}
                title={`${player.name} · Tile ${state.positions[player.id] ?? 0}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-out"
                style={{ left: `${xPct}%`, top: `${yPct}%`, zIndex: isActiveTurn ? 20 : 10 }}
              >
                <div
                  className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border-2 shadow-xl ${
                    isActiveTurn ? 'ring-2 ring-white scale-115' : ''
                  } ${isStuck ? 'opacity-80 ring-2 ring-rose-400' : ''}`}
                  style={{
                    backgroundColor: seat.fill,
                    borderColor: isMe ? '#FFFFFF' : seat.border,
                    color: seat.text,
                    boxShadow: isActiveTurn
                      ? `0 0 14px ${seat.fill}, 0 4px 10px rgba(0,0,0,0.45)`
                      : '0 3px 8px rgba(0,0,0,0.4)',
                  }}
                >
                  <CoinGlyph
                    packId={player.coinPack}
                    slotIndex={seatIdx}
                    fallbackText={player.name.slice(0, 2).toUpperCase()}
                    iconClassName="h-3.5 w-3.5 sm:h-4 sm:w-4"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Players Waiting at Candy Gate (Tile 0) */}
      {!previewMode && playersAtStart.length > 0 && (
        <div className="theme-panel mx-auto flex max-w-[556px] flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs">
          <span className="font-semibold theme-text-muted">At Candy Gate:</span>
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

      {/* Clean Board Key (Bridges, Sticky Pits, Landmarks) */}
      {!previewMode && (
        <div className="mx-auto flex max-w-[556px] flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-2 text-[11px] font-medium theme-text-muted">
          <span className="inline-flex items-center gap-1">
            <Rainbow className="h-3.5 w-3.5 text-pink-400" />
            <span>Rainbow Bridges: 5→38 · 23→44</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <LicoriceSwirlSvg className="h-3.5 w-3.5" />
            <span>Sticky Pits: 29 · 49 (Skip 1 turn)</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <CandyCastleSvg className="h-3.5 w-3.5" />
            <span>Goal: 64</span>
          </span>
        </div>
      )}
    </div>
  );
}
