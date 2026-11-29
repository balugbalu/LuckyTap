import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { BingoTicket as BingoTicketType } from '../types/game';
import { CompletedBingoLine } from '../utils/tickets';

interface BingoTicketProps {
  ticket: BingoTicketType;
  calledSet: Set<number>;
  daubedSet: Set<number>;
  winningCellKeys: Set<string>;
  completedLines?: CompletedBingoLine[];
  currentNumber: number | null;
  canPickUncalled?: boolean;
  previewMode?: boolean;
  onCellTap: (num: number) => void;
}

const BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'];

function getLineCoordinates(line: CompletedBingoLine) {
  // Cell centers in a 5x5 grid with ~2% gap: 9.2 + i * 20.4
  if (line.kind === 'horizontal') {
    const y = 9.2 + line.index * 20.4;
    return { x1: 4, y1: y, x2: 96, y2: y };
  }
  if (line.kind === 'vertical') {
    const x = 9.2 + line.index * 20.4;
    return { x1: x, y1: 4, x2: x, y2: 96 };
  }
  if (line.index === 0) {
    // Top-left to bottom-right diagonal
    return { x1: 5, y1: 5, x2: 95, y2: 95 };
  }
  // Top-right to bottom-left diagonal
  return { x1: 95, y1: 5, x2: 5, y2: 95 };
}

export function BingoTicket({
  ticket,
  calledSet,
  daubedSet,
  winningCellKeys,
  completedLines = [],
  currentNumber,
  canPickUncalled = false,
  previewMode = false,
  onCellTap,
}: BingoTicketProps) {
  const completedCount = completedLines.length;

  return (
    <div className="mx-auto w-full max-w-md select-none">
      {/* B-I-N-G-O Straight Line Progress Strip */}
      {!previewMode && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-5 gap-2">
            {BINGO_LETTERS.map((letter, idx) => {
              const lit = idx < completedCount;
              return (
                <div
                  key={letter}
                  className={`flex h-9 items-center justify-center rounded-xl border font-display text-sm font-extrabold transition-all ${
                    lit
                      ? 'border-amber-400/80 bg-amber-400/20 text-amber-200 shadow-[0_0_14px_-3px_rgba(245,158,11,0.55)]'
                      : 'border-white/[0.07] bg-slate-950/50 text-slate-500'
                  }`}
                >
                  {letter}
                </div>
              );
            })}
          </div>
          <span className="shrink-0 font-mono text-xs font-semibold text-slate-400 tabular-nums">
            {completedCount}/5 lines
          </span>
        </div>
      )}

      {/* 5x5 Ticket Grid with SVG Straight Line Overlays */}
      <div className="relative">
        <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
          {ticket.map((row, rIdx) =>
            row.map((num, cIdx) => {
              const isCalled = calledSet.has(num);
              const isDaubed = daubedSet.has(num);
              const isCurrent = currentNumber === num;
              const isWinningCell = winningCellKeys.has(`${rIdx}-${cIdx}`);

              return (
                <motion.button
                  key={`${rIdx}-${cIdx}-${num}`}
                  type="button"
                  disabled={previewMode}
                  onClick={() => onCellTap(num)}
                  whileTap={previewMode ? undefined : { scale: 0.9 }}
                  animate={isDaubed ? { scale: [1, 1.09, 1] } : { scale: 1 }}
                  transition={{
                    type: 'tween',
                    duration: 0.22,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  aria-label={`Number ${num}${isDaubed ? ', daubed' : ''}${
                    isCalled ? ', called' : canPickUncalled ? ', tap to call' : ''
                  }`}
                  className={`relative flex aspect-square min-h-[48px] items-center justify-center rounded-2xl border font-display text-lg font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:text-xl ${
                    isWinningCell
                      ? 'border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_20px_-4px_rgba(245,158,11,0.5)]'
                      : isDaubed
                      ? 'border-emerald-400/80 bg-emerald-500/25 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]'
                      : isCurrent
                      ? 'border-amber-400/80 bg-amber-500/15 text-amber-200 ring-2 ring-amber-400/40'
                      : isCalled
                      ? 'border-emerald-400/45 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                      : canPickUncalled
                      ? 'border-emerald-400/40 bg-slate-900/80 text-white hover:border-emerald-300 hover:bg-emerald-500/15'
                      : 'border-white/[0.09] bg-slate-950/60 text-slate-100 hover:border-white/[0.2] hover:bg-white/[0.06]'
                  } ${previewMode ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <span>{num}</span>

                  {isDaubed && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 600, damping: 22 }}
                      className={`absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full ${
                        isWinningCell
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-emerald-400 text-slate-950'
                      }`}
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </motion.span>
                  )}
                </motion.button>
              );
            })
          )}
        </div>

        {/* Straight Line Strike-Throughs: Horizontal, Vertical & Diagonal */}
        {completedLines.length > 0 && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {completedLines.map((line) => {
              const coords = getLineCoordinates(line);
              return (
                <motion.line
                  key={`${line.kind}-${line.index}`}
                  x1={coords.x1}
                  y1={coords.y1}
                  x2={coords.x2}
                  y2={coords.y2}
                  stroke="#FBBF24"
                  strokeOpacity={0.75}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                />
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
