import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Crown,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  BingoTicket as BingoTicketType,
  DEFAULT_HOUSIE_PRIZE_LIMITS,
  GameTicket,
  HousiePatternId,
  HousieTicket as HousieTicketType,
  MODE_CONFIGS,
  PATTERN_LABELS,
  PatternId,
  PublicRoomState,
} from '../types/game';
import {
  evaluateBingoPatterns,
  evaluateHousiePatterns,
  getTicketNumbers,
} from '../utils/tickets';
import { BingoTicket } from './BingoTicket';
import { HousieTicket } from './HousieTicket';
import { CallerArena } from './CallerArena';

interface GameArenaProps {
  roomState: PublicRoomState;
  myPlayerId: string;
  isHost: boolean;
  myTicket: GameTicket;
  daubedNumbers: number[];
  autoDaub: boolean;
  bottomDockVisible?: boolean;
  onToggleAutoDaub: () => void;
  onToggleDaub: (num: number) => void;
  onPickBingoNumber: (num: number) => void;
  onDrawHousieNumber: () => void;
  onSetAutoDraw: (seconds: number) => void;
  onClaimWin: (pattern: PatternId) => void;
  onPlayAgain: () => void;
  onFinishRound: () => void;
}

const BINGO_PATTERN_ORDER: PatternId[] = [
  'BINGO_FIVE_LINES',
  'HORIZONTAL_LINE',
  'VERTICAL_LINE',
  'DIAGONAL_LINE',
  'FOUR_CORNERS',
  'FULL_HOUSE',
];

const HOUSIE_PATTERN_ORDER: PatternId[] = [
  'FULL_HOUSE',
  'EARLY_FIVE',
  'TOP_LINE',
  'MIDDLE_LINE',
  'BOTTOM_LINE',
];

export function GameArena({
  roomState,
  myPlayerId,
  isHost,
  myTicket,
  daubedNumbers,
  autoDaub,
  bottomDockVisible = false,
  onToggleAutoDaub,
  onToggleDaub,
  onPickBingoNumber,
  onDrawHousieNumber,
  onSetAutoDraw,
  onClaimWin,
  onPlayAgain,
  onFinishRound,
}: GameArenaProps) {
  const [pendingHostAction, setPendingHostAction] = useState<
    'NEW_ROUND' | 'END_ROUND' | null
  >(null);

  const calledSet = useMemo(
    () => new Set(roomState.calledNumbers),
    [roomState.calledNumbers]
  );
  const daubedSet = useMemo(() => new Set(daubedNumbers), [daubedNumbers]);
  const totalTicketNumbers = useMemo(
    () => getTicketNumbers(myTicket).length,
    [myTicket]
  );

  const evaluation = useMemo(() => {
    if (roomState.mode === 'BINGO_25') {
      return evaluateBingoPatterns(
        myTicket as BingoTicketType,
        calledSet,
        daubedSet
      );
    }
    return evaluateHousiePatterns(
      myTicket as HousieTicketType,
      calledSet,
      daubedSet
    );
  }, [roomState.mode, myTicket, calledSet, daubedSet]);

  const housieLimits =
    roomState.housiePrizeLimits ?? DEFAULT_HOUSIE_PRIZE_LIMITS;

  const patternOrder = useMemo(() => {
    if (roomState.mode === 'BINGO_25') return BINGO_PATTERN_ORDER;
    return HOUSIE_PATTERN_ORDER.filter(
      (p) => (housieLimits[p as HousiePatternId] ?? 0) > 0
    );
  }, [roomState.mode, housieLimits]);

  const patternStatusMap = useMemo(() => {
    const map = new Map<
      PatternId,
      {
        maxClaims: number;
        winners: typeof roomState.winners;
        isFull: boolean;
        iAlreadyClaimed: boolean;
        canClaimSlot: boolean;
      }
    >();

    for (const pattern of patternOrder) {
      const maxClaims =
        roomState.mode === 'HOUSIE_99'
          ? housieLimits[pattern as HousiePatternId] ?? 1
          : 1;
      const winners = roomState.winners.filter((w) => w.pattern === pattern);
      const isFull = winners.length >= maxClaims;
      const iAlreadyClaimed = winners.some((w) => w.playerId === myPlayerId);
      map.set(pattern, {
        maxClaims,
        winners,
        isFull,
        iAlreadyClaimed,
        canClaimSlot: !isFull && !iAlreadyClaimed,
      });
    }
    return map;
  }, [patternOrder, roomState.mode, roomState.winners, housieLimits, myPlayerId]);

  const totalPrizesCount = useMemo(() => {
    if (roomState.mode === 'BINGO_25') return BINGO_PATTERN_ORDER.length;
    return patternOrder.reduce(
      (sum, p) => sum + (housieLimits[p as HousiePatternId] ?? 0),
      0
    );
  }, [roomState.mode, patternOrder, housieLimits]);

  // Patterns that are BOTH completed/marked AND still have an open slot for this player
  const readyToClaimPatterns = useMemo(
    () =>
      patternOrder.filter(
        (p) =>
          evaluation.claimablePatterns.includes(p) &&
          patternStatusMap.get(p)?.canClaimSlot
      ),
    [patternOrder, evaluation.claimablePatterns, patternStatusMap]
  );

  // Patterns ready on board if user marks their called numbers
  const unDaubedReadyPatterns = useMemo(
    () =>
      patternOrder.filter(
        (p) =>
          evaluation.boardCompletedPatterns.includes(p) &&
          !evaluation.claimablePatterns.includes(p) &&
          patternStatusMap.get(p)?.canClaimSlot
      ),
    [
      patternOrder,
      evaluation.boardCompletedPatterns,
      evaluation.claimablePatterns,
      patternStatusMap,
    ]
  );

  const primaryClaimPattern = readyToClaimPatterns[0] ?? null;
  const canClaimNow =
    roomState.phase === 'PLAYING' && primaryClaimPattern !== null;
  const isMyBingoTurn =
    roomState.mode === 'BINGO_25' &&
    roomState.phase === 'PLAYING' &&
    roomState.activeTurnPlayerId === myPlayerId;

  const activeBingoPlayer =
    roomState.mode === 'BINGO_25' && roomState.phase === 'PLAYING'
      ? roomState.players.find((p) => p.id === roomState.activeTurnPlayerId)
      : null;

  const handleBingoCellTap = (num: number) => {
    if (!calledSet.has(num) && isMyBingoTurn) {
      onPickBingoNumber(num);
      return;
    }
    onToggleDaub(num);
  };

  return (
    <main
      className={`mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:py-7 space-y-5 ${
        bottomDockVisible ? 'pb-40 lg:pb-28' : 'pb-28 lg:pb-10'
      }`}
    >
      {/* ALWAYS AT THE TOP: Winning Criteria & Live Prize Progress */}
      <section className="glass-surface rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 theme-secondary-text shrink-0" />
            <h2 className="font-display text-base font-bold theme-text">
              Winning Criteria
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold theme-text-muted tabular-nums">
            {roomState.winners.length}/{totalPrizesCount} Claimed
          </span>
        </div>

        <ul
          className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 ${
            patternOrder.length >= 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
          }`}
        >
          {patternOrder.map((pattern) => {
            const status = patternStatusMap.get(pattern)!;
            const { maxClaims, winners, isFull, iAlreadyClaimed, canClaimSlot } =
              status;
            const isReady =
              canClaimSlot && evaluation.claimablePatterns.includes(pattern);

            return (
              <li
                key={pattern}
                className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 transition-all ${
                  isFull || iAlreadyClaimed
                    ? 'theme-accent-box'
                    : isReady
                    ? 'theme-secondary-box'
                    : 'theme-panel'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isFull || iAlreadyClaimed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : isReady ? (
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Award className="h-3.5 w-3.5 opacity-60 shrink-0" />
                    )}
                    <span className="text-xs font-bold theme-text leading-tight">
                      {PATTERN_LABELS[pattern]}
                    </span>
                  </div>
                  {maxClaims > 1 && (
                    <span className="font-mono text-[11px] font-bold theme-accent-text tabular-nums shrink-0">
                      {winners.length}/{maxClaims}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  {isFull ? (
                    <span className="text-[11px] font-semibold truncate">
                      {maxClaims === 1
                        ? `Won: ${winners[0]?.playerName}`
                        : 'All won'}
                    </span>
                  ) : isReady && roomState.phase === 'PLAYING' ? (
                    <button
                      type="button"
                      onClick={() => onClaimWin(pattern)}
                      className="theme-cta w-full rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-all hover:brightness-105"
                    >
                      Claim Win
                    </button>
                  ) : iAlreadyClaimed ? (
                    <span className="text-[11px] font-bold">
                      You won ({maxClaims - winners.length} left)
                    </span>
                  ) : (
                    <span className="text-[11px] theme-text-muted truncate">
                      {maxClaims > 1
                        ? `${maxClaims - winners.length} of ${maxClaims} left`
                        : 'Open'}
                    </span>
                  )}
                </div>

                {winners.length > 0 && maxClaims > 1 && (
                  <div className="text-[10px] theme-text-soft truncate">
                    {winners.map((w) => w.playerName).join(', ')}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main Gameplay Column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Caller Spotlight & Mode Board */}
          <CallerArena
            roomState={roomState}
            myPlayerId={myPlayerId}
            isHost={isHost}
            onDrawHousieNumber={onDrawHousieNumber}
            onSetAutoDraw={onSetAutoDraw}
          />

          {/* Player's Interactive Ticket Card */}
          <section
            className={`rounded-3xl p-5 sm:p-6 transition-all duration-200 ${
              activeBingoPlayer
                ? isMyBingoTurn
                  ? 'active-focus-window'
                  : 'waiting-focus-window'
                : 'glass-surface'
            }`}
          >
            {activeBingoPlayer && (
              <div
                className={`mb-4 flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold ${
                  isMyBingoTurn ? 'theme-accent-box' : 'theme-secondary-box'
                }`}
              >
                <span>
                  {isMyBingoTurn
                    ? 'Your Turn · Pick a Number'
                    : `Waiting · ${activeBingoPlayer.name}'s Turn`}
                </span>
                <span className="font-mono text-[11px] opacity-90">
                  {isMyBingoTurn ? 'TAP A TILE' : 'WAIT'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold theme-text">
                  Your {MODE_CONFIGS[roomState.mode].shortLabel} Ticket
                </h2>
                <p className="mt-0.5 text-xs theme-text-muted">
                  Marked{' '}
                  <span className="font-mono font-bold theme-accent-text tabular-nums">
                    {daubedNumbers.length}/{totalTicketNumbers}
                  </span>{' '}
                  ·{' '}
                  {activeBingoPlayer ? (
                    isMyBingoTurn ? (
                      <span className="font-semibold theme-accent-text">
                        Your turn — tap any uncalled number to call &amp; mark it
                      </span>
                    ) : (
                      <span className="font-semibold theme-secondary-text">
                        Waiting for {activeBingoPlayer.name} to pick
                      </span>
                    )
                  ) : (
                    'Tap called numbers to mark them'
                  )}
                </p>
              </div>

              {/* Desktop Auto-Mark Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={autoDaub}
                onClick={onToggleAutoDaub}
                className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-all ${
                  autoDaub ? 'theme-accent-box' : 'theme-panel'
                }`}
              >
                <Zap className="h-4 w-4" />
                <span>Auto-Mark</span>
                <span
                  className="inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors"
                  style={{
                    backgroundColor: autoDaub
                      ? 'var(--accent)'
                      : 'var(--panel-border)',
                  }}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      autoDaub ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* Helpful nudge if player has a winning pattern on board that isn't marked yet */}
            {unDaubedReadyPatterns.length > 0 && !canClaimNow && (
              <div className="theme-secondary-box mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold">
                <span>
                  {PATTERN_LABELS[unDaubedReadyPatterns[0]]} is ready! Mark the
                  highlighted numbers or turn on Auto-Mark to claim.
                </span>
              </div>
            )}

            <div className="mt-5">
              {roomState.mode === 'BINGO_25' ? (
                <BingoTicket
                  ticket={myTicket as BingoTicketType}
                  calledSet={calledSet}
                  daubedSet={daubedSet}
                  winningCellKeys={evaluation.winningCellKeys}
                  completedLines={evaluation.completedLines}
                  currentNumber={roomState.currentNumber}
                  canPickUncalled={isMyBingoTurn}
                  onCellTap={handleBingoCellTap}
                />
              ) : (
                <HousieTicket
                  ticket={myTicket as HousieTicketType}
                  calledSet={calledSet}
                  daubedSet={daubedSet}
                  winningCellKeys={evaluation.winningCellKeys}
                  currentNumber={roomState.currentNumber}
                  onCellTap={onToggleDaub}
                />
              )}
            </div>

            {/* Desktop CLAIM WIN! Button */}
            <div
              className="mt-6 hidden lg:flex items-center justify-between gap-4 border-t pt-5"
              style={{ borderColor: 'var(--surface-border)' }}
            >
              <div className="text-xs theme-text-muted">
                {canClaimNow
                  ? `Ready to claim: ${readyToClaimPatterns
                      .map((p) => PATTERN_LABELS[p])
                      .join(', ')}`
                  : 'Complete any open winning pattern above to unlock Claim Win.'}
              </div>

              <button
                type="button"
                disabled={!canClaimNow}
                onClick={() =>
                  primaryClaimPattern && onClaimWin(primaryClaimPattern)
                }
                className={`inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-2xl px-7 py-3 text-sm font-extrabold tracking-wide transition-all ${
                  canClaimNow
                    ? 'animate-claim-pulse bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 text-slate-950 hover:brightness-105 cursor-pointer'
                    : 'theme-panel opacity-60 cursor-not-allowed'
                }`}
              >
                <Trophy className="h-5 w-5" />
                <span>
                  {canClaimNow
                    ? `CLAIM WIN! (${PATTERN_LABELS[primaryClaimPattern!]})`
                    : 'CLAIM WIN!'}
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Right Sidebar Column: Players & Host Controls */}
        <aside className="space-y-5 lg:col-span-4">
          <section className="glass-surface rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold theme-text">
                Players ({roomState.players.filter((p) => p.connected).length})
              </h3>
              <span className="text-xs theme-text-muted">Marked</span>
            </div>
            <ul className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
              {roomState.players.map((p) => {
                const isTurn =
                  roomState.mode === 'BINGO_25' &&
                  roomState.phase === 'PLAYING' &&
                  roomState.activeTurnPlayerId === p.id;

                const isSelfTurn = isTurn && p.id === myPlayerId;

                return (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-all ${
                      isTurn
                        ? isSelfTurn
                          ? 'theme-accent-box'
                          : 'theme-secondary-box'
                        : 'theme-panel'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          isTurn
                            ? 'theme-cta'
                            : p.isHost
                            ? 'theme-secondary-box'
                            : 'theme-input'
                        }`}
                      >
                        {p.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold theme-text truncate">
                          <span className="truncate">{p.name}</span>
                          {p.isHost && (
                            <Crown className="h-3.5 w-3.5 theme-secondary-text shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] font-medium theme-text-muted">
                          {isTurn
                            ? 'Picking now'
                            : p.connected
                            ? 'Ready'
                            : 'Offline'}
                        </div>
                      </div>
                    </div>

                    <span className="font-mono text-xs font-bold theme-accent-text tabular-nums shrink-0">
                      {p.daubCount}/{totalTicketNumbers}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Host Round Controls */}
            {isHost && (
              <div
                className="mt-4 flex gap-2 border-t pt-4"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                {roomState.phase === 'PLAYING' && roomState.winners.length > 0 && (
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
                    if (roomState.phase === 'PLAYING') {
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
                ? 'Start a New Game Round?'
                : 'End Current Round?'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed theme-text-soft">
              {pendingHostAction === 'NEW_ROUND'
                ? 'This game is still in progress. Starting a new round will deal fresh tickets and reset all players back to the lobby.'
                : 'Ending the round now will stop number draws and show the final winners for this round.'}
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
                  : 'Yes, End Round'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sticky Thumb-Zone Action Bar */}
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
          <button
            type="button"
            role="switch"
            aria-checked={autoDaub}
            onClick={onToggleAutoDaub}
            className={`inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-2xl border px-3.5 text-xs font-bold ${
              autoDaub ? 'theme-accent-box' : 'theme-panel'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>Auto-Mark</span>
          </button>

          <button
            type="button"
            disabled={!canClaimNow}
            onClick={() => primaryClaimPattern && onClaimWin(primaryClaimPattern)}
            className={`flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold transition-all ${
              canClaimNow
                ? 'animate-claim-pulse bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 text-slate-950'
                : 'theme-panel opacity-60'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span className="truncate">
              {canClaimNow
                ? `CLAIM WIN! (${PATTERN_LABELS[primaryClaimPattern!]})`
                : 'CLAIM WIN!'}
            </span>
          </button>
        </div>
      </div>
    </main>
  );
}
