import { useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  BingoTicket as BingoTicketType,
  GameTicket,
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
  'TOP_LINE',
  'MIDDLE_LINE',
  'BOTTOM_LINE',
  'EARLY_FIVE',
];

export function GameArena({
  roomState,
  myPlayerId,
  isHost,
  myTicket,
  daubedNumbers,
  autoDaub,
  onToggleAutoDaub,
  onToggleDaub,
  onPickBingoNumber,
  onDrawHousieNumber,
  onSetAutoDraw,
  onClaimWin,
  onPlayAgain,
  onFinishRound,
}: GameArenaProps) {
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

  const claimedPatternsSet = useMemo(
    () => new Set(roomState.winners.map((w) => w.pattern)),
    [roomState.winners]
  );

  const patternOrder =
    roomState.mode === 'BINGO_25' ? BINGO_PATTERN_ORDER : HOUSIE_PATTERN_ORDER;

  // Patterns that are BOTH completed/daubed AND not yet claimed by anyone
  const readyToClaimPatterns = useMemo(
    () =>
      patternOrder.filter(
        (p) =>
          evaluation.claimablePatterns.includes(p) && !claimedPatternsSet.has(p)
      ),
    [patternOrder, evaluation.claimablePatterns, claimedPatternsSet]
  );

  // Patterns ready on board if user daubs their called numbers
  const unDaubedReadyPatterns = useMemo(
    () =>
      patternOrder.filter(
        (p) =>
          evaluation.boardCompletedPatterns.includes(p) &&
          !evaluation.claimablePatterns.includes(p) &&
          !claimedPatternsSet.has(p)
      ),
    [
      patternOrder,
      evaluation.boardCompletedPatterns,
      evaluation.claimablePatterns,
      claimedPatternsSet,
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
    <main className="mx-auto w-full max-w-7xl px-4 py-5 pb-28 sm:px-6 lg:py-7 lg:pb-10">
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
                className={`mb-4 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold ${
                  isMyBingoTurn
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                }`}
              >
                <span>
                  {isMyBingoTurn
                    ? 'Active Focus · Your Turn to Pick'
                    : `Standby · ${activeBingoPlayer.name} has the active turn`}
                </span>
                <span className="font-mono text-[11px] opacity-80">
                  {isMyBingoTurn ? 'TAP A TILE' : 'WAIT'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Your {MODE_CONFIGS[roomState.mode].shortLabel} Ticket
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Daubed{' '}
                  <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                    {daubedNumbers.length}/{totalTicketNumbers}
                  </span>{' '}
                  ·{' '}
                  {activeBingoPlayer ? (
                    isMyBingoTurn ? (
                      <span className="font-semibold text-emerald-300">
                        Your turn — tap any uncalled number to call &amp; stamp
                      </span>
                    ) : (
                      <span className="font-semibold text-amber-300">
                        Waiting for {activeBingoPlayer.name} to pick
                      </span>
                    )
                  ) : (
                    'Tap called numbers to stamp'
                  )}
                </p>
              </div>

              {/* Desktop Auto-Daub Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={autoDaub}
                onClick={onToggleAutoDaub}
                className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  autoDaub
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/[0.1] bg-slate-950/50 text-slate-300 hover:bg-white/[0.06]'
                }`}
              >
                <Zap
                  className={`h-4 w-4 ${
                    autoDaub ? 'text-emerald-400 fill-emerald-400/30' : 'text-slate-400'
                  }`}
                />
                <span>Auto-Daub</span>
                <span
                  className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                    autoDaub ? 'bg-emerald-400' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-slate-950 transition-transform ${
                      autoDaub ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* Helpful nudge if player has a winning pattern on board that isn't daubed yet */}
            {unDaubedReadyPatterns.length > 0 && !canClaimNow && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
                <span>
                  {PATTERN_LABELS[unDaubedReadyPatterns[0]]} is called! Daub the
                  highlighted numbers or enable Auto-Daub to claim.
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
            <div className="mt-6 hidden lg:flex items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
              <div className="text-xs text-slate-400">
                {canClaimNow
                  ? `Ready to claim: ${readyToClaimPatterns
                      .map((p) => PATTERN_LABELS[p])
                      .join(', ')}`
                  : 'Complete any unclaimed winning pattern to activate Claim Win.'}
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
                    : 'border border-white/[0.08] bg-slate-900/70 text-slate-500 cursor-not-allowed'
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

        {/* Right Sidebar Column: Patterns, Roster, Winners */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Winning Patterns Card */}
          <section className="glass-surface rounded-3xl p-5">
            <h3 className="font-display text-base font-bold text-white">
              Winning Patterns
            </h3>
            <ul className="mt-3 space-y-2">
              {patternOrder.map((pattern) => {
                const winner = roomState.winners.find(
                  (w) => w.pattern === pattern
                );
                const isReady = evaluation.claimablePatterns.includes(pattern);

                return (
                  <li
                    key={pattern}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${
                      winner
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : isReady
                        ? 'border-amber-400/50 bg-amber-400/12'
                        : 'border-white/[0.07] bg-slate-950/45'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {winner ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : isReady ? (
                        <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                      ) : (
                        <Award className="h-4 w-4 text-slate-500 shrink-0" />
                      )}
                      <span className="text-sm font-semibold text-white">
                        {PATTERN_LABELS[pattern]}
                      </span>
                    </div>

                    {winner ? (
                      <span className="text-xs font-medium text-emerald-300 truncate max-w-[130px]">
                        {winner.playerName}
                      </span>
                    ) : isReady && roomState.phase === 'PLAYING' ? (
                      <button
                        type="button"
                        onClick={() => onClaimWin(pattern)}
                        className="rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-amber-300"
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">Open</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Players & Progress */}
          <section className="glass-surface rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">
                Players ({roomState.players.filter((p) => p.connected).length})
              </h3>
              <span className="text-xs text-slate-400">Live Daubs</span>
            </div>
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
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
                          ? 'border-emerald-400/75 bg-emerald-500/20 shadow-[0_0_20px_-6px_rgba(16,185,129,0.5)]'
                          : 'border-amber-400/75 bg-amber-500/15 shadow-[0_0_20px_-6px_rgba(245,158,11,0.45)]'
                        : 'border-white/[0.06] bg-slate-950/45 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          isTurn
                            ? isSelfTurn
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-amber-400 text-slate-950'
                            : p.isHost
                            ? 'bg-amber-400/20 text-amber-300'
                            : 'bg-white/[0.08] text-slate-200'
                        }`}
                      >
                        {p.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                          <span className="truncate">{p.name}</span>
                          {p.isHost && (
                            <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                          )}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            isTurn
                              ? isSelfTurn
                                ? 'text-emerald-300'
                                : 'text-amber-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {isTurn
                            ? 'Active Focus · Picking'
                            : p.connected
                            ? 'Active'
                            : 'Offline'}
                        </div>
                      </div>
                    </div>

                    <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums shrink-0">
                      {p.daubCount}/{totalTicketNumbers}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Host Round Controls */}
            {isHost && (
              <div className="mt-4 flex gap-2 border-t border-white/[0.08] pt-4">
                {roomState.phase === 'PLAYING' && roomState.winners.length > 0 && (
                  <button
                    type="button"
                    onClick={onFinishRound}
                    className="flex-1 min-h-[44px] rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 text-xs font-semibold text-slate-200 hover:bg-white/[0.1]"
                  >
                    End Round
                  </button>
                )}
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>New Round</span>
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Mobile Sticky Thumb-Zone Action Bar (<= 15% height) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.1] bg-[#0B0F19]/92 px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={autoDaub}
            onClick={onToggleAutoDaub}
            className={`inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-2xl border px-3.5 text-xs font-semibold ${
              autoDaub
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-white/[0.12] bg-white/[0.05] text-slate-300'
            }`}
          >
            <Zap
              className={`h-4 w-4 ${
                autoDaub ? 'text-emerald-400 fill-emerald-400/30' : 'text-slate-400'
              }`}
            />
            <span>Auto</span>
          </button>

          <button
            type="button"
            disabled={!canClaimNow}
            onClick={() => primaryClaimPattern && onClaimWin(primaryClaimPattern)}
            className={`flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold transition-all ${
              canClaimNow
                ? 'animate-claim-pulse bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 text-slate-950'
                : 'border border-white/[0.08] bg-slate-900 text-slate-500'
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
