import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Candy,
  Crown,
  Dices,
  Flag,
  Home,
  Navigation,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  CandyCard,
  CoinIconPackId,
  MODE_CONFIGS,
  PublicRoomState,
} from '../types/game';
import { AppThemeId, CustomThemeConfig } from '../types/theme';
import {
  SNAKES_LADDERS_CONFIGS,
  getBoardThemeSetup,
  getValidLudoTokenIndices,
} from '../utils/boardGames';
import { CoinGlyph, getCoinPackDef } from '../utils/coinPacks';
import { CoinPackPicker } from './CoinPackPicker';
import { SnakesLaddersBoard } from './SnakesLaddersBoard';
import { LudoBoard } from './LudoBoard';
import { CandyLandBoard } from './CandyLandBoard';
import { CandyLandmarkIllustration } from './CandyArtwork';

interface BoardGameArenaProps {
  roomState: PublicRoomState;
  myPlayerId: string;
  isHost: boolean;
  theme: AppThemeId;
  customTheme: CustomThemeConfig | null;
  bottomDockVisible?: boolean;
  passAndPlay?: boolean;
  onRollDice: () => void;
  onMoveLudoToken: (tokenIndex: number) => void;
  onDrawCandyCard?: () => void;
  onUpdateMyCoinPack?: (coinPack: CoinIconPackId) => void;
  onPlayAgain: () => void;
  onFinishRound: () => void;
}

const DIE_PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function ThemedDiceFace({
  value,
  diceBg,
  diceBorder,
  dicePip,
  size = 'lg',
}: {
  value: number | null;
  diceBg: string;
  diceBorder: string;
  dicePip: string;
  size?: 'sm' | 'lg';
}) {
  const pips = value ? DIE_PIP_POSITIONS[value] ?? [4] : [];
  const boxClass =
    size === 'lg' ? 'h-16 w-16 p-2.5 rounded-2xl' : 'h-11 w-11 p-1.5 rounded-xl';
  const dotClass = size === 'lg' ? 'h-2.5 w-2.5' : 'h-1.5 w-1.5';

  return (
    <div
      className={`${boxClass} grid grid-cols-3 grid-rows-3 place-items-center border-2 shadow-lg shrink-0 transition-transform duration-200`}
      style={{ backgroundColor: diceBg, borderColor: diceBorder }}
      aria-label={value ? `Dice showing ${value}` : 'Dice ready'}
    >
      {value ? (
        Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={`${dotClass} rounded-full transition-opacity ${
              pips.includes(i) ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ backgroundColor: dicePip }}
          />
        ))
      ) : (
        <span
          className="col-span-3 row-span-3 font-display text-lg font-extrabold"
          style={{ color: dicePip }}
        >
          ?
        </span>
      )}
    </div>
  );
}

function CandyCardFace({
  card,
  setup,
  size = 'lg',
}: {
  card: CandyCard | null;
  setup: ReturnType<typeof getBoardThemeSetup>;
  size?: 'sm' | 'lg';
}) {
  const palette = setup.candyPalette;
  const frameClass =
    size === 'lg'
      ? 'h-20 w-14 rounded-2xl p-1.5'
      : 'h-12 w-9 rounded-xl p-1';

  if (!card) {
    return (
      <div
        className={`${frameClass} relative flex flex-col items-center justify-center border-2 shadow-lg shrink-0`}
        style={{
          backgroundColor: setup.diceBg,
          borderColor: setup.diceBorder,
          boxShadow: '3px 3px 0 rgba(0,0,0,0.22)',
        }}
      >
        <div
          className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-dashed"
          style={{ borderColor: setup.diceBorder }}
        >
          <Candy
            className={size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5'}
            style={{ color: setup.dicePip }}
          />
          {size === 'lg' && (
            <span
              className="mt-1 text-[8px] font-extrabold uppercase tracking-wider"
              style={{ color: setup.dicePip }}
            >
              Deck
            </span>
          )}
        </div>
      </div>
    );
  }

  if (card.kind === 'SPECIAL' && card.landmark) {
    return (
      <div
        className={`${frameClass} relative flex flex-col items-center justify-between border-2 shadow-lg shrink-0`}
        style={{
          backgroundColor: palette.castleBg,
          borderColor: palette.castleBorder,
          color: palette.castleText,
          boxShadow: `0 0 14px ${palette.castleBorder}55, inset 0 2px 0 rgba(255,255,255,0.45)`,
        }}
      >
        <span className="self-start text-[8px] font-extrabold leading-none">
          ★
        </span>
        <CandyLandmarkIllustration
          id={card.landmark}
          className={size === 'lg' ? 'h-8 w-8 drop-shadow' : 'h-5 w-5'}
        />
        <span className="self-end text-[8px] font-extrabold leading-none">
          ★
        </span>
      </div>
    );
  }

  const swatch = card.color ? palette.pathColors[card.color] : null;
  const gemClass =
    size === 'lg'
      ? card.count === 2
        ? 'h-5 w-5 rounded-md'
        : 'h-7 w-7 rounded-lg'
      : card.count === 2
      ? 'h-3 w-3 rounded-[4px]'
      : 'h-4 w-4 rounded-md';

  return (
    <div
      className={`${frameClass} relative flex flex-col items-center justify-between border-2 shadow-lg shrink-0`}
      style={{
        backgroundColor: '#FFFDF9',
        borderColor: swatch?.border ?? setup.diceBorder,
        boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.7), 0 4px 10px rgba(0,0,0,0.22)',
      }}
    >
      <span
        className="self-start font-mono text-[8px] sm:text-[9px] font-extrabold leading-none"
        style={{ color: swatch?.border ?? '#BE185D' }}
      >
        {card.count === 2 ? '2×' : '1×'}
      </span>

      <div
        className={`flex items-center justify-center ${
          card.count === 2 ? 'flex-col gap-1' : ''
        }`}
      >
        <span
          className={`${gemClass} border border-b-2 shadow-sm`}
          style={{
            backgroundColor: swatch?.fill ?? '#EC4899',
            borderColor: swatch?.border ?? '#BE185D',
            boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45)',
          }}
        />
        {card.count === 2 && (
          <span
            className={`${gemClass} border border-b-2 shadow-sm`}
            style={{
              backgroundColor: swatch?.fill ?? '#EC4899',
              borderColor: swatch?.border ?? '#BE185D',
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45)',
            }}
          />
        )}
      </div>

      <span
        className="self-end font-mono text-[8px] sm:text-[9px] font-extrabold leading-none"
        style={{ color: swatch?.border ?? '#BE185D' }}
      >
        {card.count === 2 ? '2×' : '1×'}
      </span>
    </div>
  );
}

export function BoardGameArena({
  roomState,
  myPlayerId,
  isHost,
  theme,
  customTheme,
  bottomDockVisible = false,
  passAndPlay = false,
  onRollDice,
  onMoveLudoToken,
  onDrawCandyCard,
  onUpdateMyCoinPack,
  onPlayAgain,
  onFinishRound,
}: BoardGameArenaProps) {
  const [pendingHostAction, setPendingHostAction] = useState<
    'NEW_ROUND' | 'END_ROUND' | null
  >(null);
  const [coinPickerOpen, setCoinPickerOpen] = useState<boolean>(false);

  const setup = useMemo(
    () => getBoardThemeSetup(theme, customTheme),
    [theme, customTheme]
  );

  const cfg = MODE_CONFIGS[roomState.mode];
  const isPlaying = roomState.phase === 'PLAYING';
  const activePlayer = isPlaying
    ? roomState.players.find((p) => p.id === roomState.activeTurnPlayerId) ?? null
    : null;
  const myPlayer = roomState.players.find((p) => p.id === myPlayerId) ?? null;
  const isMyTurn = Boolean(isPlaying && roomState.activeTurnPlayerId === myPlayerId);

  const slState = roomState.snakesLaddersState;
  const ludoState = roomState.ludoState;
  const candyState = roomState.candyLandState;
  const isCandyLand = roomState.mode === 'CANDY_LAND';

  const slDiffCfg =
    SNAKES_LADDERS_CONFIGS[slState?.difficulty ?? roomState.snakesLaddersDifficulty ?? 'EASY'] ??
    SNAKES_LADDERS_CONFIGS.EASY;

  const currentDice =
    roomState.mode === 'SNAKES_LADDERS'
      ? slState?.lastDice ?? null
      : ludoState?.lastDice ?? null;

  const eventText =
    roomState.mode === 'SNAKES_LADDERS'
      ? slState?.lastEventText ?? ''
      : roomState.mode === 'CANDY_LAND'
      ? candyState?.lastEventText ?? ''
      : ludoState?.lastEventText ?? '';

  const seatMap =
    roomState.mode === 'SNAKES_LADDERS'
      ? slState?.seatByPlayerId ?? {}
      : roomState.mode === 'CANDY_LAND'
      ? candyState?.seatByPlayerId ?? {}
      : ludoState?.seatByPlayerId ?? {};

  const ludoPendingRoll =
    roomState.mode === 'LUDO' ? ludoState?.pendingRoll ?? null : null;

  const myValidLudoTokens = useMemo(() => {
    if (
      roomState.mode !== 'LUDO' ||
      !isMyTurn ||
      ludoPendingRoll === null ||
      !ludoState
    ) {
      return [];
    }
    const myTokens = ludoState.tokens[myPlayerId] ?? [-1, -1, -1, -1];
    return getValidLudoTokenIndices(myTokens, ludoPendingRoll);
  }, [isMyTurn, ludoPendingRoll, ludoState, myPlayerId, roomState.mode]);

  const canRollNow =
    isPlaying &&
    isMyTurn &&
    (roomState.mode === 'SNAKES_LADDERS' ||
      (roomState.mode === 'LUDO' && ludoPendingRoll === null));

  const canDrawCandyNow = isPlaying && isMyTurn && isCandyLand;

  const canMoveLudoNow =
    isPlaying &&
    roomState.mode === 'LUDO' &&
    isMyTurn &&
    ludoPendingRoll !== null;

  const mySeatIdx = seatMap[myPlayerId] ?? 0;
  const mySeat = setup.seats[mySeatIdx % 4];
  const myCoinPack: CoinIconPackId = myPlayer?.coinPack ?? 'ROYALTY';

  const renderTokenStatusIcon = (pos: number) => {
    if (pos === -1) {
      return <Home className="h-3 w-3 opacity-75" aria-label="In yard" />;
    }
    if (pos === 56) {
      return <Crown className="h-3 w-3 theme-secondary-text" aria-label="Finished" />;
    }
    if (pos >= 51) {
      return (
        <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold">
          <Flag className="h-2.5 w-2.5" />
          {pos - 50}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold opacity-85">
        <Navigation className="h-2.5 w-2.5" />
        {pos + 1}
      </span>
    );
  };

  return (
    <main
      className={`mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:py-7 space-y-5 ${
        bottomDockVisible ? 'pb-40 lg:pb-28' : 'pb-28 lg:pb-10'
      }`}
    >
      {/* Top Theme-Based Game Banner */}
      <section className="glass-surface rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="theme-accent-box flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-extrabold theme-text truncate">
                {setup.boardTitle} · {cfg.shortLabel}
                {roomState.mode === 'SNAKES_LADDERS'
                  ? ` (${slDiffCfg.label} ${slDiffCfg.maxTile})`
                  : ''}
              </h1>
              <p className="text-xs theme-text-muted truncate">
                {roomState.mode === 'SNAKES_LADDERS'
                  ? `${setup.snakesSubtitle} · Ladder = Extra Turn`
                  : isCandyLand
                  ? setup.candySubtitle
                  : setup.ludoSubtitle}
              </p>
            </div>
          </div>

          <div
            className={`rounded-2xl px-3.5 py-2 text-xs font-bold shrink-0 ${
              isPlaying
                ? isMyTurn
                  ? 'theme-accent-box'
                  : 'theme-secondary-box'
                : 'theme-panel'
            }`}
          >
            {isPlaying
              ? passAndPlay && activePlayer
                ? isCandyLand
                  ? `${activePlayer.name}'s Turn · Draw Card`
                  : canMoveLudoNow
                  ? `${activePlayer.name}'s Turn · Move Token (${ludoPendingRoll})`
                  : `${activePlayer.name}'s Turn · Roll Dice`
                : isCandyLand
                ? isMyTurn
                  ? 'Your Turn · Draw Card'
                  : activePlayer
                  ? `${activePlayer.name}'s Turn`
                  : 'Match Active'
                : canMoveLudoNow
                ? `Your Turn · Move a Token (${ludoPendingRoll})`
                : isMyTurn
                ? 'Your Turn · Roll Dice'
                : activePlayer
                ? `${activePlayer.name}'s Turn`
                : 'Match Active'
              : 'Round Complete'}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main Interactive Board */}
        <section
          className={`rounded-3xl p-3.5 sm:p-5 lg:col-span-8 transition-all ${
            isPlaying
              ? isMyTurn
                ? 'active-focus-window'
                : 'waiting-focus-window'
              : 'glass-surface'
          }`}
        >
          {/* Live Move Feed Banner */}
          {eventText && (
            <div className="theme-panel mb-3.5 flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-semibold theme-text">
              <Sparkles className="h-4 w-4 theme-accent-text shrink-0" />
              <span>{eventText}</span>
            </div>
          )}

          {roomState.mode === 'SNAKES_LADDERS' && slState ? (
            <SnakesLaddersBoard
              players={roomState.players}
              state={slState}
              activeTurnPlayerId={roomState.activeTurnPlayerId}
              myPlayerId={myPlayerId}
              theme={theme}
              customTheme={customTheme}
            />
          ) : roomState.mode === 'CANDY_LAND' && candyState ? (
            <CandyLandBoard
              players={roomState.players}
              state={candyState}
              activeTurnPlayerId={roomState.activeTurnPlayerId}
              myPlayerId={myPlayerId}
              theme={theme}
              customTheme={customTheme}
            />
          ) : roomState.mode === 'LUDO' && ludoState ? (
            <LudoBoard
              players={roomState.players}
              state={ludoState}
              activeTurnPlayerId={roomState.activeTurnPlayerId}
              myPlayerId={myPlayerId}
              theme={theme}
              customTheme={customTheme}
              onMoveToken={onMoveLudoToken}
            />
          ) : null}
        </section>

        {/* Right Sidebar: Turn Action + Ludo Token Picker + Player Standings + Host Controls */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Action Card (Dice OR Candy Card) */}
          <section className="glass-surface rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold theme-text">
                {isCandyLand ? 'Candy Deck & Turn' : 'Dice & Turn'}
              </h2>
              <span className="font-mono text-xs theme-text-muted tabular-nums">
                Move #{roomState.turnIndex}
              </span>
            </div>

            {isCandyLand ? (
              <>
                <div className="theme-panel flex items-center gap-4 rounded-2xl p-3.5">
                  <CandyCardFace card={candyState?.lastCard ?? null} setup={setup} />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold theme-text truncate">
                      {candyState?.lastCard
                        ? candyState.lastCard.label
                        : isMyTurn
                        ? 'Ready to Draw'
                        : activePlayer
                        ? `Waiting for ${activePlayer.name}`
                        : 'Round Ended'}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug theme-text-muted">
                      {isMyTurn
                        ? passAndPlay && activePlayer
                          ? `${activePlayer.name}, draw a Candy card to advance.`
                          : 'Draw a color or sweet card to advance along the path.'
                        : 'Card draws update live for all players.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canDrawCandyNow}
                  onClick={() => onDrawCandyCard?.()}
                  className={`flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl px-5 text-sm font-extrabold transition-all ${
                    canDrawCandyNow
                      ? 'theme-cta hover:brightness-105 active:scale-[0.99] cursor-pointer'
                      : 'theme-panel opacity-55 cursor-not-allowed'
                  }`}
                >
                  <Candy className="h-5 w-5" />
                  <span>
                    {canDrawCandyNow
                      ? 'Draw Candy Card'
                      : activePlayer
                      ? `${activePlayer.name}'s Turn…`
                      : 'Finished'}
                  </span>
                </button>
              </>
            ) : (
              <>
                <div className="theme-panel flex items-center gap-4 rounded-2xl p-3.5">
                  <ThemedDiceFace
                    value={currentDice}
                    diceBg={setup.diceBg}
                    diceBorder={setup.diceBorder}
                    dicePip={setup.dicePip}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold theme-text">
                      {canMoveLudoNow
                        ? `${passAndPlay && activePlayer ? `${activePlayer.name} rolled` : 'You rolled'} ${ludoPendingRoll}!`
                        : isMyTurn
                        ? passAndPlay && activePlayer
                          ? `${activePlayer.name} — Ready to Roll`
                          : 'Ready to Roll'
                        : activePlayer
                        ? `Waiting for ${activePlayer.name}`
                        : 'Round Ended'}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug theme-text-muted">
                      {canMoveLudoNow
                        ? 'Tap a glowing token on the board or pick one below.'
                        : isMyTurn
                        ? roomState.mode === 'SNAKES_LADDERS'
                          ? 'Roll dice to advance. Climb any ladder for an extra roll!'
                          : 'Roll a 6 to launch a token from your yard.'
                        : 'Dice updates live when the active player rolls.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canRollNow}
                  onClick={onRollDice}
                  className={`flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl px-5 text-sm font-extrabold transition-all ${
                    canRollNow
                      ? 'theme-cta hover:brightness-105 active:scale-[0.99] cursor-pointer'
                      : 'theme-panel opacity-55 cursor-not-allowed'
                  }`}
                >
                  <Dices className="h-5 w-5" />
                  <span>
                    {canRollNow
                      ? 'Roll Dice'
                      : canMoveLudoNow
                      ? `Select Token (${ludoPendingRoll})`
                      : activePlayer
                      ? `${activePlayer.name}'s Turn…`
                      : 'Finished'}
                  </span>
                </button>
              </>
            )}

            {/* Quick-Tap Ludo Token Selector (Icons + Numbers) */}
            {canMoveLudoNow && ludoState && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs font-bold theme-accent-text">
                  <span className="inline-flex items-center gap-1.5">
                    <Dices className="h-3.5 w-3.5" />
                    <span>+{ludoPendingRoll}</span>
                  </span>
                  <span className="text-[11px] font-medium theme-text-muted">
                    Tap token
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(ludoState.tokens[myPlayerId] ?? [-1, -1, -1, -1]).map(
                    (pos, idx) => {
                      const valid = myValidLudoTokens.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={!valid}
                          onClick={() => onMoveLudoToken(idx)}
                          aria-label={`Move token ${idx + 1}`}
                          className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl border p-2 transition-all ${
                            valid
                              ? 'theme-accent-box cursor-pointer hover:brightness-105 active:scale-95'
                              : 'theme-panel opacity-35 cursor-not-allowed'
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full border-2 shadow ${
                              valid ? 'ring-2 ring-white/80' : ''
                            }`}
                            style={{
                              backgroundColor: mySeat.fill,
                              borderColor: mySeat.border,
                              color: mySeat.text,
                            }}
                          >
                            <CoinGlyph
                              packId={myCoinPack}
                              slotIndex={idx}
                              fallbackText={String(idx + 1)}
                              iconClassName="h-3.5 w-3.5"
                            />
                          </span>
                          <div className="flex items-center justify-center leading-none theme-text-muted">
                            {renderTokenStatusIcon(pos)}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Players & Coin Icon Pack Card */}
          <section className="glass-surface rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold theme-text">
                Players ({roomState.players.filter((p) => p.connected).length}/
                {cfg.maxPlayers})
              </h3>
              {onUpdateMyCoinPack ? (
                <button
                  type="button"
                  onClick={() => setCoinPickerOpen((v) => !v)}
                  className="theme-panel inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-bold hover:opacity-85"
                >
                  <CoinGlyph
                    packId={myCoinPack}
                    slotIndex={0}
                    fallbackText="A"
                    iconClassName="h-3.5 w-3.5 theme-accent-text"
                  />
                  <span>{getCoinPackDef(myCoinPack).label}</span>
                </button>
              ) : (
                <span className="text-xs theme-text-muted">
                  {roomState.mode === 'LUDO' ? 'Home' : 'Tile'}
                </span>
              )}
            </div>

            {coinPickerOpen && onUpdateMyCoinPack && (
              <div className="theme-panel mt-3 rounded-2xl p-3">
                <CoinPackPicker
                  value={myCoinPack}
                  compact
                  title={
                    passAndPlay && activePlayer
                      ? `${activePlayer.name}'s Coin Icons`
                      : 'Your Coin Icon Pack'
                  }
                  onChange={(pack) => {
                    onUpdateMyCoinPack(pack);
                    setCoinPickerOpen(false);
                  }}
                />
              </div>
            )}

            <ul className="mt-3 space-y-2">
              {roomState.players.map((p, idx) => {
                const seatIdx = seatMap[p.id] ?? idx % 4;
                const seat = setup.seats[seatIdx % 4];
                const isTurn = isPlaying && roomState.activeTurnPlayerId === p.id;
                const progressText =
                  roomState.mode === 'SNAKES_LADDERS'
                    ? `${slState?.positions[p.id] ?? 0}/${slDiffCfg.maxTile}`
                    : isCandyLand
                    ? `${candyState?.positions[p.id] ?? 0}/64`
                    : `${(ludoState?.tokens[p.id] ?? [-1, -1, -1, -1]).filter((t) => t === 56).length}/4`;

                return (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-all ${
                      isTurn
                        ? p.id === myPlayerId
                          ? 'theme-accent-box'
                          : 'theme-secondary-box'
                        : 'theme-panel'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 shadow"
                        style={{
                          backgroundColor: seat.fill,
                          borderColor: seat.border,
                          color: seat.text,
                        }}
                      >
                        <CoinGlyph
                          packId={p.coinPack}
                          slotIndex={seatIdx}
                          fallbackText={p.name.slice(0, 2).toUpperCase()}
                          iconClassName="h-3.5 w-3.5"
                          textClassName="text-[10px] font-extrabold leading-none"
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold theme-text truncate">
                          <span className="truncate">{p.name}</span>
                          {p.isHost && (
                            <Crown className="h-3.5 w-3.5 theme-secondary-text shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] theme-text-muted">
                          {seat.label} · {getCoinPackDef(p.coinPack).label} ·{' '}
                          {isTurn
                            ? 'Active'
                            : p.connected
                            ? 'Ready'
                            : 'Offline'}
                        </div>
                      </div>
                    </div>

                    <span className="font-mono text-xs font-bold theme-accent-text tabular-nums shrink-0">
                      {progressText}
                    </span>
                  </li>
                );
              })}
            </ul>

            {isHost && (
              <div
                className="mt-4 flex gap-2 border-t pt-4"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                {isPlaying && (
                  <button
                    type="button"
                    onClick={() => setPendingHostAction('END_ROUND')}
                    className="theme-panel flex-1 min-h-[44px] rounded-xl px-3 text-xs font-bold hover:opacity-85"
                  >
                    End Round
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) {
                      setPendingHostAction('NEW_ROUND');
                    } else {
                      onPlayAgain();
                    }
                  }}
                  className="theme-accent-box flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold hover:opacity-85"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>New Round</span>
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Host Round Reset Confirmation Modal */}
      {pendingHostAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm round action"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'var(--modal-backdrop)' }}
        >
          <div
            className="glass-surface relative w-full max-w-sm rounded-3xl p-6 text-center"
            style={{ backgroundColor: 'var(--surface-solid)' }}
          >
            <button
              type="button"
              onClick={() => setPendingHostAction(null)}
              aria-label="Cancel"
              className="theme-panel absolute right-4 top-4 inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:opacity-80"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="theme-secondary-box mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h2 className="mt-4 font-display text-lg font-extrabold theme-text">
              {pendingHostAction === 'NEW_ROUND'
                ? 'Start a New Board Match?'
                : 'End Current Match?'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed theme-text-soft">
              {pendingHostAction === 'NEW_ROUND'
                ? 'This match is still in progress. Starting a new round will reset all pieces and return players to the lobby.'
                : 'Ending the match now will finish the current board game.'}
            </p>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingHostAction(null)}
                className="theme-panel flex-1 min-h-[46px] rounded-2xl px-4 text-xs font-bold hover:opacity-85"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = pendingHostAction;
                  setPendingHostAction(null);
                  if (action === 'NEW_ROUND') {
                    onPlayAgain();
                  } else {
                    onFinishRound();
                  }
                }}
                className="theme-cta flex-1 min-h-[46px] rounded-2xl px-4 text-xs font-bold hover:brightness-105"
              >
                {pendingHostAction === 'NEW_ROUND'
                  ? 'Yes, New Round'
                  : 'Yes, End Match'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sticky Thumb-Zone Dice / Card / Token Action Bar */}
      <div
        className={
          bottomDockVisible
            ? 'theme-sticky-bar fixed left-3 right-3 z-30 rounded-2xl border px-3 py-2 shadow-xl backdrop-blur-xl lg:hidden'
            : 'theme-sticky-bar fixed bottom-0 left-0 right-0 z-30 border-t px-4 py-2.5 backdrop-blur-xl lg:hidden'
        }
        style={
          bottomDockVisible
            ? { bottom: 'calc(84px + env(safe-area-inset-bottom))' }
            : undefined
        }
      >
        <div className="mx-auto flex max-w-xl items-center gap-3">
          {isCandyLand ? (
            <>
              <CandyCardFace
                card={candyState?.lastCard ?? null}
                setup={setup}
                size="sm"
              />
              <button
                type="button"
                disabled={!canDrawCandyNow}
                onClick={() => onDrawCandyCard?.()}
                className={`flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold transition-all ${
                  canDrawCandyNow ? 'theme-cta' : 'theme-panel opacity-60'
                }`}
              >
                <Candy className="h-4 w-4" />
                <span className="truncate">
                  {canDrawCandyNow
                    ? 'Draw Candy Card'
                    : activePlayer
                    ? `${activePlayer.name}'s Turn`
                    : 'Round Complete'}
                </span>
              </button>
            </>
          ) : (
            <>
              <ThemedDiceFace
                value={currentDice}
                diceBg={setup.diceBg}
                diceBorder={setup.diceBorder}
                dicePip={setup.dicePip}
                size="sm"
              />

              {canMoveLudoNow && ludoState ? (
                <div className="grid flex-1 grid-cols-4 gap-1.5">
                  {(ludoState.tokens[myPlayerId] ?? [-1, -1, -1, -1]).map(
                    (pos, tIdx) => {
                      const valid = myValidLudoTokens.includes(tIdx);
                      return (
                        <button
                          key={tIdx}
                          type="button"
                          disabled={!valid}
                          onClick={() => onMoveLudoToken(tIdx)}
                          aria-label={`Move token ${tIdx + 1}`}
                          className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1 transition-all ${
                            valid
                              ? 'theme-accent-box cursor-pointer active:scale-95'
                              : 'theme-panel opacity-30 cursor-not-allowed'
                          }`}
                        >
                          <span
                            className="flex h-5 w-5 items-center justify-center rounded-full border"
                            style={{
                              backgroundColor: mySeat.fill,
                              borderColor: mySeat.border,
                              color: mySeat.text,
                            }}
                          >
                            <CoinGlyph
                              packId={myCoinPack}
                              slotIndex={tIdx}
                              fallbackText={String(tIdx + 1)}
                              iconClassName="h-3 w-3"
                              textClassName="font-mono text-[10px] font-extrabold leading-none"
                            />
                          </span>
                          <div className="leading-none theme-text-muted">
                            {renderTokenStatusIcon(pos)}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canRollNow}
                  onClick={onRollDice}
                  className={`flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold transition-all ${
                    canRollNow ? 'theme-cta' : 'theme-panel opacity-60'
                  }`}
                >
                  <Dices className="h-4 w-4" />
                  <span className="truncate">
                    {canRollNow
                      ? 'Roll Dice'
                      : activePlayer
                      ? `${activePlayer.name}'s Turn`
                      : 'Round Complete'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
