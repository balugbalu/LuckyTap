import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Dices,
  Eraser,
  Grid3X3,
  ListChecks,
  RotateCcw,
  Shuffle,
  SkipForward,
  Sparkles,
  Ticket,
  Timer,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
  X,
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
  cryptoRandomInt,
  evaluateBingoPatterns,
  evaluateHousiePatterns,
  generateTicketForMode,
  getTicketNumbers,
} from '../utils/tickets';
import { soundEngine } from '../utils/sound';
import { BingoTicket } from './BingoTicket';
import { HousieTicket } from './HousieTicket';

export type OfflineHousieView = 'TICKET' | 'CALLER' | 'BOTH';

interface SoloTicketArenaProps {
  initialMode: GameMode;
  initialTicket: GameTicket;
  initialHousieView?: OfflineHousieView;
  bottomDockVisible?: boolean;
  onExit: () => void;
}

interface SoloClaimEntry {
  id: string;
  pattern: PatternId;
  patternLabel: string;
  claimedBy: 'YOU' | 'OTHER';
  markedCountAtClaim: number;
  claimedAt: number;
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
  initialHousieView = 'TICKET',
  bottomDockVisible = false,
  onExit,
}: SoloTicketArenaProps) {
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [ticket, setTicket] = useState<GameTicket>(initialTicket);
  const [housieView, setHousieView] =
    useState<OfflineHousieView>(initialHousieView);
  const [daubedNumbers, setDaubedNumbers] = useState<number[]>([]);
  const [lastMarked, setLastMarked] = useState<number | null>(null);
  const [claimLog, setClaimLog] = useState<SoloClaimEntry[]>([]);
  const [celebrateBanner, setCelebrateBanner] = useState<string | null>(null);

  // Offline Housie Number Picker / Caller state (1-99)
  const [calledNumbers, setCalledNumbers] = useState<number[]>([]);
  const [autoDrawSec, setAutoDrawSec] = useState<number>(0);
  const [speakCalls, setSpeakCalls] = useState<boolean>(false);
  const [autoMarkTicket, setAutoMarkTicket] = useState<boolean>(true);

  const [pendingConfirm, setPendingConfirm] = useState<
    | { kind: 'CLEAR_MARKS' }
    | { kind: 'CLEAR_CALLER' }
    | { kind: 'NEW_TICKET'; targetMode: GameMode }
    | { kind: 'EXIT_HOME' }
    | null
  >(null);

  const daubedSet = useMemo(() => new Set(daubedNumbers), [daubedNumbers]);
  const ticketNumbers = useMemo(() => getTicketNumbers(ticket), [ticket]);
  const ticketNumberSet = useMemo(() => new Set(ticketNumbers), [ticketNumbers]);
  const totalNumbers = ticketNumbers.length;

  const calledSet = useMemo(() => new Set(calledNumbers), [calledNumbers]);
  const currentCalledNumber =
    calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null;
  const recentCalls = useMemo(
    () => [...calledNumbers].slice(-8).reverse(),
    [calledNumbers]
  );

  const showCaller = mode === 'HOUSIE_99' && housieView !== 'TICKET';
  const showTicket = mode === 'BINGO_25' || housieView !== 'CALLER';

  const speakNumber = useCallback(
    (num: number) => {
      if (!speakCalls) return;
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(`Number ${num}`);
          utter.rate = 0.95;
          window.speechSynthesis.speak(utter);
        }
      } catch {}
    },
    [speakCalls]
  );

  const recordPickedNumber = useCallback(
    (num: number) => {
      soundEngine.playCall();
      speakNumber(num);
      setCalledNumbers((prev) => (prev.includes(num) ? prev : [...prev, num]));
      if (autoMarkTicket && ticketNumberSet.has(num)) {
        setLastMarked(num);
        setDaubedNumbers((prev) => (prev.includes(num) ? prev : [...prev, num]));
      }
    },
    [autoMarkTicket, speakNumber, ticketNumberSet]
  );

  const calledNumbersRef = useRef<number[]>(calledNumbers);
  calledNumbersRef.current = calledNumbers;

  const handleDrawRandomHousie = useCallback(() => {
    const called = new Set(calledNumbersRef.current);
    const remaining: number[] = [];
    for (let n = 1; n <= 99; n++) {
      if (!called.has(n)) remaining.push(n);
    }
    if (remaining.length === 0) {
      setAutoDrawSec(0);
      return;
    }
    const picked = remaining[cryptoRandomInt(0, remaining.length - 1)];
    recordPickedNumber(picked);
  }, [recordPickedNumber]);

  const handleToggleBoardNumber = (num: number) => {
    if (calledSet.has(num)) {
      soundEngine.playDaub();
      setCalledNumbers((prev) => prev.filter((n) => n !== num));
      return;
    }
    recordPickedNumber(num);
  };

  const handleUndoLastCall = () => {
    if (calledNumbers.length === 0) return;
    soundEngine.playDaub();
    setCalledNumbers((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    if (!showCaller || autoDrawSec <= 0) return;
    if (calledNumbers.length >= 99) {
      setAutoDrawSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      handleDrawRandomHousie();
    }, autoDrawSec * 1000);
    return () => window.clearInterval(timer);
  }, [autoDrawSec, calledNumbers.length, handleDrawRandomHousie, showCaller]);

  useEffect(() => {
    return () => {
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {}
    };
  }, []);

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

  const claimByPattern = useMemo(() => {
    const map = new Map<PatternId, SoloClaimEntry>();
    for (const entry of claimLog) {
      map.set(entry.pattern, entry);
    }
    return map;
  }, [claimLog]);

  const readyToClaim = useMemo(
    () =>
      patternOrder.filter(
        (p) =>
          evaluation.claimablePatterns.includes(p) && !claimByPattern.has(p)
      ),
    [patternOrder, evaluation.claimablePatterns, claimByPattern]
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

  const applyNewTicket = (targetMode: GameMode = mode) => {
    soundEngine.playDaub();
    setMode(targetMode);
    if (targetMode === 'BINGO_25') {
      setAutoDrawSec(0);
    }
    setTicket(generateTicketForMode(targetMode));
    setDaubedNumbers([]);
    setLastMarked(null);
    setClaimLog([]);
    setCelebrateBanner(null);
    setPendingConfirm(null);
  };

  const applyClearMarks = () => {
    soundEngine.playDaub();
    setDaubedNumbers([]);
    setLastMarked(null);
    setClaimLog([]);
    setCelebrateBanner(null);
    setPendingConfirm(null);
  };

  const applyClearCaller = () => {
    soundEngine.playDaub();
    setCalledNumbers([]);
    setAutoDrawSec(0);
    setPendingConfirm(null);
  };

  const requestNewTicket = (targetMode: GameMode = mode) => {
    setPendingConfirm({ kind: 'NEW_TICKET', targetMode });
  };

  const requestClearMarks = () => {
    if (daubedNumbers.length === 0 && claimLog.length === 0) return;
    setPendingConfirm({ kind: 'CLEAR_MARKS' });
  };

  const handleClaimMine = (pattern: PatternId) => {
    if (claimByPattern.has(pattern)) return;
    const entry: SoloClaimEntry = {
      id: `${pattern}-${Date.now()}`,
      pattern,
      patternLabel: PATTERN_LABELS[pattern],
      claimedBy: 'YOU',
      markedCountAtClaim: daubedNumbers.length,
      claimedAt: Date.now(),
    };
    setClaimLog((prev) => [entry, ...prev]);
    setCelebrateBanner(`You claimed ${PATTERN_LABELS[pattern]}!`);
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

  const handleMarkClaimedByOther = (pattern: PatternId) => {
    if (claimByPattern.has(pattern)) return;
    soundEngine.playDaub();
    const entry: SoloClaimEntry = {
      id: `${pattern}-${Date.now()}`,
      pattern,
      patternLabel: PATTERN_LABELS[pattern],
      claimedBy: 'OTHER',
      markedCountAtClaim: daubedNumbers.length,
      claimedAt: Date.now(),
    };
    setClaimLog((prev) => [entry, ...prev]);
  };

  const handleUndoClaim = (pattern: PatternId) => {
    soundEngine.playDaub();
    setClaimLog((prev) => prev.filter((item) => item.pattern !== pattern));
    setCelebrateBanner(null);
  };

  const primaryReady = readyToClaim[0] ?? null;
  const myWinsCount = claimLog.filter((c) => c.claimedBy === 'YOU').length;

  return (
    <main
      className={`mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:py-7 space-y-5 ${
        bottomDockVisible ? 'pb-40 lg:pb-28' : 'pb-28 lg:pb-10'
      }`}
    >
      {/* Top Header Bar: Mode + Offline Housie Picker/Ticket Switcher */}
      <section className="glass-surface rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPendingConfirm({ kind: 'EXIT_HOME' })}
              className="theme-panel inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-bold hover:opacity-85"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Home</span>
            </button>
            <div>
              <div className="flex items-center gap-1.5">
                {showCaller && !showTicket ? (
                  <Grid3X3 className="h-4 w-4 theme-accent-text" />
                ) : (
                  <Ticket className="h-4 w-4 theme-accent-text" />
                )}
                <h1 className="font-display text-base sm:text-lg font-bold theme-text">
                  {mode === 'HOUSIE_99'
                    ? showCaller && !showTicket
                      ? 'Offline Housie Caller (1–99)'
                      : showCaller
                      ? 'Offline Housie · Picker & Ticket'
                      : 'Paper Game Ticket'
                    : 'Paper Game Ticket'}
                </h1>
              </div>
              <p className="text-xs theme-text-muted">
                {mode === 'HOUSIE_99' && showCaller
                  ? 'Draw random numbers, set an auto-timer, or tap any number 1–99 directly.'
                  : 'Listen to the caller in your room and tap numbers as they are called.'}
              </p>
            </div>
          </div>

          {/* Bingo 25 / Housie 99 Switcher */}
          <div className="theme-panel grid grid-cols-2 gap-1 rounded-xl p-1">
            {(['BINGO_25', 'HOUSIE_99'] as GameMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => m !== mode && requestNewTicket(m)}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition-all ${
                  mode === m ? 'theme-cta' : 'theme-text-muted hover:opacity-85'
                }`}
              >
                {MODE_CONFIGS[m].shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Offline Housie Role Selector (Ticket Only | Number Picker 1-99 | Picker + Ticket) */}
        {mode === 'HOUSIE_99' && (
          <div className="theme-panel grid grid-cols-3 gap-1.5 rounded-2xl p-1.5">
            {(
              [
                { id: 'TICKET', label: 'Paper Ticket' },
                { id: 'CALLER', label: 'Number Picker' },
                { id: 'BOTH', label: 'Picker + Ticket' },
              ] as { id: OfflineHousieView; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setHousieView(opt.id)}
                className={`min-h-[40px] rounded-xl px-2 text-xs font-bold transition-all ${
                  housieView === opt.id
                    ? 'theme-accent-box'
                    : 'theme-text-muted hover:opacity-85'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* OFFLINE HOUSIE NUMBER PICKER & MASTER BOARD (1-99) */}
      {showCaller && (
        <section className="glass-surface rounded-3xl p-5 sm:p-6 space-y-5">
          {/* Spotlight: Current Number, History, Draw Button & Auto-Draw */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="theme-secondary-box relative flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl shadow-lg">
                <AnimatePresence mode="popLayout">
                  {currentCalledNumber !== null ? (
                    <motion.span
                      key={currentCalledNumber}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.7, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                      className="font-display text-4xl font-extrabold tabular-nums"
                    >
                      {currentCalledNumber}
                    </motion.span>
                  ) : (
                    <span className="font-display text-2xl font-bold opacity-50">
                      —
                    </span>
                  )}
                </AnimatePresence>
              </div>

              <div>
                <div className="text-xs font-medium theme-text-muted">
                  Current Picked Number ·{' '}
                  <span className="font-mono font-bold theme-text tabular-nums">
                    {calledNumbers.length}/99
                  </span>
                </div>
                <div className="mt-1 font-display text-xl font-bold theme-text">
                  {currentCalledNumber !== null
                    ? `Number ${currentCalledNumber}`
                    : 'Ready to Pick or Draw'}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs theme-text-muted mr-1">Recent:</span>
                  {recentCalls.length === 0 ? (
                    <span className="text-xs theme-text-muted">None yet</span>
                  ) : (
                    recentCalls.map((n, idx) => (
                      <span
                        key={n}
                        className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg border px-1.5 font-mono text-xs font-bold tabular-nums ${
                          idx === 0 ? 'theme-secondary-box' : 'theme-panel'
                        }`}
                      >
                        {n}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:items-end">
              <button
                type="button"
                onClick={handleDrawRandomHousie}
                disabled={calledNumbers.length >= 99}
                className="theme-cta inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl px-6 py-3 text-sm font-bold transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Dices className="h-5 w-5" />
                <span>
                  {calledNumbers.length >= 99
                    ? 'All 99 Called'
                    : 'Draw Random Number (1–99)'}
                </span>
              </button>

              {/* Auto-Draw Timer & Utility Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="theme-panel flex items-center gap-1 rounded-xl p-1">
                  <span className="flex items-center gap-1 px-2 text-xs theme-text-muted">
                    <Timer className="h-3.5 w-3.5" />
                    Auto
                  </span>
                  {[0, 5, 8, 12].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={calledNumbers.length >= 99}
                      onClick={() => setAutoDrawSec(sec)}
                      className={`min-h-[34px] rounded-lg px-2.5 font-mono text-xs font-bold transition-colors ${
                        autoDrawSec === sec
                          ? 'theme-cta'
                          : 'theme-text hover:opacity-80'
                      }`}
                    >
                      {sec === 0 ? 'Off' : `${sec}s`}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setSpeakCalls((v) => !v)}
                  aria-pressed={speakCalls}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-all ${
                    speakCalls ? 'theme-accent-box' : 'theme-panel hover:opacity-85'
                  }`}
                >
                  {speakCalls ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 opacity-65" />
                  )}
                  <span>Voice {speakCalls ? 'On' : 'Off'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive 1-99 Number Picker Board */}
          <div
            className="border-t pt-4 space-y-3"
            style={{ borderColor: 'var(--surface-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold theme-text">
                Tap Any Number to Pick / Unpick (1–99) ·{' '}
                <span className="font-mono theme-accent-text tabular-nums">
                  {99 - calledNumbers.length} left
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {showTicket && (
                  <button
                    type="button"
                    onClick={() => setAutoMarkTicket((v) => !v)}
                    aria-pressed={autoMarkTicket}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                      autoMarkTicket
                        ? 'theme-accent-box'
                        : 'theme-panel theme-text-muted'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Auto-Mark Ticket</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleUndoLastCall}
                  disabled={calledNumbers.length === 0}
                  className="theme-panel inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold hover:opacity-85 disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Undo Last</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    calledNumbers.length > 0 &&
                    setPendingConfirm({ kind: 'CLEAR_CALLER' })
                  }
                  disabled={calledNumbers.length === 0}
                  className="theme-panel inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold hover:opacity-85 disabled:opacity-40"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Reset Board</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
              {Array.from({ length: 99 }, (_, i) => i + 1).map((num) => {
                const isCalled = calledSet.has(num);
                const isCurrent = currentCalledNumber === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleToggleBoardNumber(num)}
                    aria-pressed={isCalled}
                    aria-label={
                      isCalled ? `Unpick number ${num}` : `Pick number ${num}`
                    }
                    className={`flex min-h-[36px] sm:min-h-[40px] items-center justify-center rounded-lg border font-mono text-xs sm:text-sm font-bold tabular-nums transition-all active:scale-95 ${
                      isCurrent
                        ? 'theme-secondary-box ring-2 ring-white/60'
                        : isCalled
                        ? 'theme-accent-box'
                        : 'theme-panel opacity-75 hover:opacity-100'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Winning Criteria & Paper Ticket Sections */}
      {showTicket && (
        <>
          <section className="glass-surface rounded-3xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 theme-secondary-text shrink-0" />
                <h2 className="font-display text-base font-bold theme-text">
                  Winning Criteria ({MODE_CONFIGS[mode].shortLabel} · Paper Play)
                </h2>
              </div>
              <span className="font-mono text-xs font-semibold theme-text-muted tabular-nums">
                {claimLog.length}/{patternOrder.length} Claimed
                {myWinsCount > 0 ? ` (${myWinsCount} Yours)` : ''}
              </span>
            </div>

            <ul
              className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 ${
                patternOrder.length >= 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
              }`}
            >
              {patternOrder.map((pattern) => {
                const existingClaim = claimByPattern.get(pattern);
                const isWonByMe = existingClaim?.claimedBy === 'YOU';
                const isTakenByOther = existingClaim?.claimedBy === 'OTHER';
                const isReady =
                  !existingClaim && evaluation.claimablePatterns.includes(pattern);

                return (
                  <li
                    key={pattern}
                    className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 transition-all ${
                      isWonByMe
                        ? 'theme-accent-box'
                        : isTakenByOther
                        ? 'theme-panel opacity-75'
                        : isReady
                        ? 'theme-secondary-box'
                        : 'theme-panel'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isWonByMe ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      ) : isTakenByOther ? (
                        <UserCheck className="h-3.5 w-3.5 opacity-75 shrink-0" />
                      ) : isReady ? (
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Award className="h-3.5 w-3.5 opacity-60 shrink-0" />
                      )}
                      <span
                        className={`text-xs font-bold theme-text leading-tight ${
                          isTakenByOther ? 'line-through opacity-80' : ''
                        }`}
                      >
                        {PATTERN_LABELS[pattern]}
                      </span>
                    </div>

                    {isWonByMe ? (
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11px] font-bold">Won by You</span>
                        <button
                          type="button"
                          onClick={() => handleUndoClaim(pattern)}
                          className="inline-flex items-center gap-1 rounded-lg border border-current/25 px-2 py-1 text-[10px] font-bold hover:opacity-80"
                        >
                          <RotateCcw className="h-2.5 w-2.5" />
                          <span>Undo</span>
                        </button>
                      </div>
                    ) : isTakenByOther ? (
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11px] font-semibold theme-text-muted">
                          Taken
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUndoClaim(pattern)}
                          className="theme-input inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold hover:opacity-85"
                        >
                          <RotateCcw className="h-2.5 w-2.5" />
                          <span>Undo</span>
                        </button>
                      </div>
                    ) : isReady ? (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => handleClaimMine(pattern)}
                          className="theme-cta w-full rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-all hover:brightness-105"
                        >
                          Claim Win!
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkClaimedByOther(pattern)}
                          className="theme-panel flex w-full items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold hover:opacity-85"
                        >
                          <SkipForward className="h-3 w-3" />
                          <span>Skip (Taken)</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11px] theme-text-muted">Open</span>
                        <button
                          type="button"
                          onClick={() => handleMarkClaimedByOther(pattern)}
                          title="Mark this win as already claimed by someone else"
                          className="theme-input rounded-lg px-2 py-1 text-[10px] font-bold theme-text-soft hover:opacity-90"
                        >
                          Mark Claimed
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="glass-surface rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b" style={{ borderColor: 'var(--surface-border)' }}>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className="theme-text-muted">Marked: </span>
                  <span className="font-mono font-extrabold theme-accent-text tabular-nums">
                    {daubedNumbers.length}/{totalNumbers}
                  </span>
                </div>
                {lastMarked !== null && (
                  <div>
                    <span className="theme-text-muted">Last marked: </span>
                    <span className="font-mono font-extrabold theme-secondary-text tabular-nums">
                      {lastMarked}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={requestClearMarks}
                  disabled={daubedNumbers.length === 0 && claimLog.length === 0}
                  className="theme-panel inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold hover:opacity-85 disabled:opacity-40"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Clear Marks</span>
                </button>
                <button
                  type="button"
                  onClick={() => requestNewTicket(mode)}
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
                  calledSet={showCaller ? calledSet : daubedSet}
                  daubedSet={daubedSet}
                  winningCellKeys={evaluation.winningCellKeys}
                  currentNumber={showCaller ? currentCalledNumber : lastMarked}
                  onCellTap={handleToggleNumber}
                />
              )}
            </div>

            {/* Desktop Primary Claim Win + Skip CTA */}
            <div
              className="mt-6 hidden lg:flex items-center justify-between gap-4 border-t pt-5"
              style={{ borderColor: 'var(--surface-border)' }}
            >
              <p className="text-xs theme-text-muted">
                {primaryReady
                  ? `Ready to claim: ${readyToClaim
                      .map((p) => PATTERN_LABELS[p])
                      .join(', ')}`
                  : 'Tap any number on your ticket to mark or unmark it.'}
              </p>
              <div className="flex items-center gap-2.5">
                {primaryReady && (
                  <button
                    type="button"
                    onClick={() => handleMarkClaimedByOther(primaryReady)}
                    className="theme-panel inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl px-4 text-xs font-bold hover:opacity-85"
                  >
                    <SkipForward className="h-4 w-4" />
                    <span>Skip (Already Claimed)</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!primaryReady}
                  onClick={() => primaryReady && handleClaimMine(primaryReady)}
                  className={`inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-2xl px-7 py-3 text-sm font-extrabold transition-all ${
                    primaryReady
                      ? 'animate-claim-pulse bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 text-slate-950 hover:brightness-105 cursor-pointer'
                      : 'theme-panel opacity-55 cursor-not-allowed'
                  }`}
                >
                  <Trophy className="h-5 w-5" />
                  <span>
                    {primaryReady
                      ? `CLAIM WIN! (${PATTERN_LABELS[primaryReady]})`
                      : 'CLAIM WIN!'}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Claimed Wins List */}
          <section className="glass-surface rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 theme-accent-text shrink-0" />
                <h2 className="font-display text-base font-bold theme-text">
                  Claimed Wins List
                </h2>
              </div>
              <span className="font-mono text-xs font-semibold theme-text-muted tabular-nums">
                {claimLog.length} {claimLog.length === 1 ? 'Entry' : 'Entries'}
              </span>
            </div>

            {claimLog.length === 0 ? (
              <p className="theme-panel rounded-2xl px-4 py-3.5 text-xs theme-text-muted">
                No wins claimed yet. Tap <strong>Claim Win!</strong> when your
                ticket completes a pattern, or tap <strong>Mark Claimed</strong> on
                any prize above if someone else in the room wins it first.
              </p>
            ) : (
              <ul className="space-y-2">
                {claimLog.map((entry) => (
                  <li
                    key={entry.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                      entry.claimedBy === 'YOU'
                        ? 'theme-accent-box'
                        : 'theme-panel'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {entry.claimedBy === 'YOU' ? (
                        <Trophy className="h-4 w-4 shrink-0" />
                      ) : (
                        <UserCheck className="h-4 w-4 opacity-75 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold theme-text truncate">
                          {entry.patternLabel}
                        </div>
                        <div className="text-[11px] theme-text-muted">
                          {entry.claimedBy === 'YOU'
                            ? 'Claimed by You'
                            : 'Claimed by Someone Else (Skipped)'}{' '}
                          · at {entry.markedCountAtClaim}/{totalNumbers} marked
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUndoClaim(entry.pattern)}
                      className="theme-input inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold hover:opacity-85 shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Undo</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {/* Mobile Sticky Bottom Action Bar */}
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
        <div className="mx-auto flex max-w-xl items-center gap-2">
          {showCaller && !showTicket ? (
            <button
              type="button"
              onClick={handleDrawRandomHousie}
              disabled={calledNumbers.length >= 99}
              className="theme-cta flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold disabled:opacity-50"
            >
              <Dices className="h-4 w-4" />
              <span>
                {calledNumbers.length >= 99
                  ? 'All 99 Called'
                  : `Draw Number (${99 - calledNumbers.length} left)`}
              </span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => requestNewTicket(mode)}
                className="theme-panel inline-flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-xs font-bold"
              >
                <Shuffle className="h-4 w-4 theme-accent-text" />
                <span className="hidden sm:inline">New Ticket</span>
              </button>

              {primaryReady && (
                <button
                  type="button"
                  onClick={() => handleMarkClaimedByOther(primaryReady)}
                  aria-label={`Skip ${PATTERN_LABELS[primaryReady]} because someone already claimed it`}
                  className="theme-panel inline-flex min-h-[46px] shrink-0 items-center gap-1 rounded-2xl px-3 text-xs font-bold"
                >
                  <SkipForward className="h-4 w-4" />
                  <span>Skip</span>
                </button>
              )}

              <button
                type="button"
                disabled={!primaryReady}
                onClick={() => primaryReady && handleClaimMine(primaryReady)}
                className={`flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold transition-all ${
                  primaryReady
                    ? 'animate-claim-pulse bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 text-slate-950'
                    : 'theme-panel opacity-55'
                }`}
              >
                <Trophy className="h-4 w-4" />
                <span className="truncate">
                  {primaryReady
                    ? `CLAIM WIN! (${PATTERN_LABELS[primaryReady]})`
                    : 'CLAIM WIN!'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm action"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'var(--modal-backdrop)' }}
        >
          <div
            className="glass-surface relative w-full max-w-sm rounded-3xl p-6 text-center"
            style={{ backgroundColor: 'var(--surface-solid)' }}
          >
            <button
              type="button"
              onClick={() => setPendingConfirm(null)}
              aria-label="Cancel"
              className="theme-panel absolute right-4 top-4 inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:opacity-80"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="theme-secondary-box mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h2 className="mt-4 font-display text-lg font-extrabold theme-text">
              {pendingConfirm.kind === 'CLEAR_MARKS'
                ? 'Clear All Marks?'
                : pendingConfirm.kind === 'CLEAR_CALLER'
                ? 'Reset Number Picker Board?'
                : pendingConfirm.kind === 'EXIT_HOME'
                ? 'Leave Offline Session?'
                : 'Get a New Ticket?'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed theme-text-soft">
              {pendingConfirm.kind === 'CLEAR_MARKS'
                ? daubedNumbers.length > 0
                  ? `You have ${daubedNumbers.length} marked ${
                      daubedNumbers.length === 1 ? 'number' : 'numbers'
                    } on this ticket. Clearing will remove all marks and claimed wins.`
                  : 'Clearing will reset your claimed wins list for this ticket.'
                : pendingConfirm.kind === 'CLEAR_CALLER'
                ? `You have picked ${calledNumbers.length} ${
                    calledNumbers.length === 1 ? 'number' : 'numbers'
                  } on the 1–99 board. Resetting will clear all called numbers.`
                : pendingConfirm.kind === 'EXIT_HOME'
                ? 'Going back to the home screen will end your current offline session.'
                : daubedNumbers.length > 0 || claimLog.length > 0
                ? `You have ${daubedNumbers.length} marked ${
                    daubedNumbers.length === 1 ? 'number' : 'numbers'
                  } on your current ticket. Generating a new ticket will replace it and reset your marks and wins list.`
                : 'Are you sure you want to replace your current ticket with a brand new one?'}
            </p>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="theme-panel flex-1 min-h-[46px] rounded-2xl px-4 text-xs font-bold hover:opacity-85"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingConfirm.kind === 'CLEAR_MARKS') {
                    applyClearMarks();
                  } else if (pendingConfirm.kind === 'CLEAR_CALLER') {
                    applyClearCaller();
                  } else if (pendingConfirm.kind === 'EXIT_HOME') {
                    setPendingConfirm(null);
                    onExit();
                  } else {
                    applyNewTicket(pendingConfirm.targetMode);
                  }
                }}
                className="theme-cta flex-1 min-h-[46px] rounded-2xl px-4 text-xs font-bold hover:brightness-105"
              >
                {pendingConfirm.kind === 'CLEAR_MARKS'
                  ? 'Yes, Clear Marks'
                  : pendingConfirm.kind === 'CLEAR_CALLER'
                  ? 'Yes, Reset Board'
                  : pendingConfirm.kind === 'EXIT_HOME'
                  ? 'Yes, Leave'
                  : 'Yes, New Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
