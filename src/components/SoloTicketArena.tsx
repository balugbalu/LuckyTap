import { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Eraser,
  Shuffle,
  Sparkles,
  Ticket,
  Trophy,
} from 'lucide-react';
import {
  BingoTicket as BingoTicketType,
  GameMode,
  GameTicket,
  HousieTicket as HousieTicketType,
  MODE_CONFIGS,
  PATTERN_LABELS,
  PatternId,
} from '../types/game';
import {
  evaluateBingoPatterns,
  evaluateHousiePatterns,
  generateTicketForMode,
  getTicketNumbers,
} from '../utils/tickets';
import { soundEngine } from '../utils/sound';
import { BingoTicket } from './BingoTicket';
import { HousieTicket } from './HousieTicket';

interface SoloTicketArenaProps {
  initialMode: GameMode;
  initialTicket: GameTicket;
  onExit: () => void;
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

export function SoloTicketArena({
  initialMode,
  initialTicket,
  onExit,
}: SoloTicketArenaProps) {
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [ticket, setTicket] = useState<GameTicket>(initialTicket);
  const [daubedNumbers, setDaubedNumbers] = useState<number[]>([]);
  const [lastMarked, setLastMarked] = useState<number | null>(null);
  const [claimedPatterns, setClaimedPatterns] = useState<PatternId[]>([]);
  const [celebrateBanner, setCelebrateBanner] = useState<string | null>(null);

  const daubedSet = useMemo(() => new Set(daubedNumbers), [daubedNumbers]);
  const totalNumbers = useMemo(() => getTicketNumbers(ticket).length, [ticket]);

  const evaluation = useMemo(() => {
    if (mode === 'BINGO_25') {
      return evaluateBingoPatterns(
        ticket as BingoTicketType,
        daubedSet,
        daubedSet
      );
    }
    return evaluateHousiePatterns(
      ticket as HousieTicketType,
      daubedSet,
      daubedSet
    );
  }, [mode, ticket, daubedSet]);

  const patternOrder =
    mode === 'BINGO_25' ? BINGO_PATTERN_ORDER : HOUSIE_PATTERN_ORDER;

  const readyToShout = useMemo(
    () =>
      patternOrder.filter(
        (p) =>
          evaluation.claimablePatterns.includes(p) &&
          !claimedPatterns.includes(p)
      ),
    [patternOrder, evaluation.claimablePatterns, claimedPatterns]
  );

  const handleToggleNumber = (num: number) => {
    soundEngine.playDaub();
    setDaubedNumbers((prev) => {
      if (prev.includes(num)) {
        return prev.filter((n) => n !== num);
      }
      setLastMarked(num);
      return [...prev, num];
    });
  };

  const handleNewTicket = (targetMode: GameMode = mode) => {
    soundEngine.playDaub();
    setMode(targetMode);
    setTicket(generateTicketForMode(targetMode));
    setDaubedNumbers([]);
    setLastMarked(null);
    setClaimedPatterns([]);
    setCelebrateBanner(null);
  };

  const handleClearMarks = () => {
    soundEngine.playDaub();
    setDaubedNumbers([]);
    setLastMarked(null);
    setClaimedPatterns([]);
    setCelebrateBanner(null);
  };

  const handleMarkClaimed = (pattern: PatternId) => {
    if (claimedPatterns.includes(pattern)) return;
    setClaimedPatterns((prev) => [...prev, pattern]);
    setCelebrateBanner(`${PATTERN_LABELS[pattern]} Won!`);
    soundEngine.playWin();
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#10B981', '#F59E0B', '#FB7185', '#38BDF8', '#F8FAFC'],
      });
    } catch {}
  };

  const primaryReady = readyToShout[0] ?? null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 pb-28 sm:px-6 lg:py-7 lg:pb-10 space-y-5">
      {/* ALWAYS AT TOP: Winning Criteria */}
      <section className="glass-surface rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 theme-secondary-text shrink-0" />
            <h2 className="font-display text-base font-bold theme-text">
              Winning Criteria ({MODE_CONFIGS[mode].shortLabel} · Paper Play)
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold theme-text-muted tabular-nums">
            {claimedPatterns.length}/{patternOrder.length} Marked Won
          </span>
        </div>

        <ul
          className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 ${
            patternOrder.length >= 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
          }`}
        >
          {patternOrder.map((pattern) => {
            const isWon = claimedPatterns.includes(pattern);
            const isReady =
              !isWon && evaluation.claimablePatterns.includes(pattern);

            return (
              <li
                key={pattern}
                className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 transition-all ${
                  isWon
                    ? 'theme-accent-box'
                    : isReady
                    ? 'theme-secondary-box'
                    : 'theme-panel'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {isWon ? (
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

                {isWon ? (
                  <span className="text-[11px] font-bold">Won</span>
                ) : isReady ? (
                  <button
                    type="button"
                    onClick={() => handleMarkClaimed(pattern)}
                    className="theme-cta w-full rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-all hover:brightness-105"
                  >
                    Shout Win!
                  </button>
                ) : (
                  <span className="text-[11px] theme-text-muted">Open</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Main Ticket & Quick Paper-Play Controls */}
      <section className="glass-surface rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              className="theme-panel inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-bold hover:opacity-85"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Home</span>
            </button>
            <div>
              <div className="flex items-center gap-1.5">
                <Ticket className="h-4 w-4 theme-accent-text" />
                <h1 className="font-display text-lg font-bold theme-text">
                  Paper Game Ticket
                </h1>
              </div>
              <p className="text-xs theme-text-muted">
                Listen to the caller in your room and tap numbers as they are
                called.
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="theme-panel grid grid-cols-2 gap-1 rounded-xl p-1">
            {(['BINGO_25', 'HOUSIE_99'] as GameMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => m !== mode && handleNewTicket(m)}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition-all ${
                  mode === m ? 'theme-cta' : 'theme-text-muted hover:opacity-85'
                }`}
              >
                {MODE_CONFIGS[m].shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Status & Actions Bar */}
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y py-3.5"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <span className="theme-text-muted">Marked: </span>
              <span className="font-mono font-extrabold theme-accent-text tabular-nums">
                {daubedNumbers.length}/{totalNumbers}
              </span>
            </div>
            {lastMarked !== null && (
              <div>
                <span className="theme-text-muted">Last tapped: </span>
                <span className="font-mono font-extrabold theme-secondary-text tabular-nums">
                  {lastMarked}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleClearMarks}
              disabled={daubedNumbers.length === 0}
              className="theme-panel inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold hover:opacity-85 disabled:opacity-40"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Clear Marks</span>
            </button>
            <button
              type="button"
              onClick={() => handleNewTicket(mode)}
              className="theme-accent-box inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold hover:opacity-90"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>New Ticket</span>
            </button>
          </div>
        </div>

        {celebrateBanner && (
          <div className="theme-secondary-box mt-4 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs font-bold">
            <span>
              {celebrateBanner} Keep playing on this ticket for any remaining
              prizes, or tap New Ticket for the next round.
            </span>
            <button
              type="button"
              onClick={() => setCelebrateBanner(null)}
              className="underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-5">
          {mode === 'BINGO_25' ? (
            <BingoTicket
              ticket={ticket as BingoTicketType}
              calledSet={daubedSet}
              daubedSet={daubedSet}
              winningCellKeys={evaluation.winningCellKeys}
              completedLines={evaluation.completedLines}
              currentNumber={lastMarked}
              onCellTap={handleToggleNumber}
            />
          ) : (
            <HousieTicket
              ticket={ticket as HousieTicketType}
              calledSet={daubedSet}
              daubedSet={daubedSet}
              winningCellKeys={evaluation.winningCellKeys}
              currentNumber={lastMarked}
              onCellTap={handleToggleNumber}
            />
          )}
        </div>

        {/* Desktop Primary Shout Win CTA */}
        <div
          className="mt-6 hidden lg:flex items-center justify-between gap-4 border-t pt-5"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <p className="text-xs theme-text-muted">
            {primaryReady
              ? `Pattern ready: ${readyToShout
                  .map((p) => PATTERN_LABELS[p])
                  .join(', ')}`
              : 'Tap any number on your ticket to mark or unmark it.'}
          </p>
          <button
            type="button"
            disabled={!primaryReady}
            onClick={() => primaryReady && handleMarkClaimed(primaryReady)}
            className={`inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-2xl px-7 py-3 text-sm font-extrabold transition-all ${
              primaryReady
                ? 'animate-claim-pulse bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 text-slate-950 hover:brightness-105 cursor-pointer'
                : 'theme-panel opacity-55 cursor-not-allowed'
            }`}
          >
            <Trophy className="h-5 w-5" />
            <span>
              {primaryReady
                ? `SHOUT WIN! (${PATTERN_LABELS[primaryReady]})`
                : 'SHOUT WIN!'}
            </span>
          </button>
        </div>
      </section>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="theme-sticky-bar fixed bottom-0 left-0 right-0 z-30 border-t px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <button
            type="button"
            onClick={() => handleNewTicket(mode)}
            className="theme-panel inline-flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-2xl px-3.5 text-xs font-bold"
          >
            <Shuffle className="h-4 w-4 theme-accent-text" />
            <span>New Ticket</span>
          </button>

          <button
            type="button"
            disabled={!primaryReady}
            onClick={() => primaryReady && handleMarkClaimed(primaryReady)}
            className={`flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold transition-all ${
              primaryReady
                ? 'animate-claim-pulse bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 text-slate-950'
                : 'theme-panel opacity-55'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span className="truncate">
              {primaryReady
                ? `SHOUT WIN! (${PATTERN_LABELS[primaryReady]})`
                : 'SHOUT WIN!'}
            </span>
          </button>
        </div>
      </div>
    </main>
  );
}
