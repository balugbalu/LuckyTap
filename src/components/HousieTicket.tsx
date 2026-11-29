import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { HousieTicket as HousieTicketType } from '../types/game';

interface HousieTicketProps {
  ticket: HousieTicketType;
  calledSet: Set<number>;
  daubedSet: Set<number>;
  winningCellKeys: Set<string>;
  currentNumber: number | null;
  previewMode?: boolean;
  onCellTap: (num: number) => void;
}

const COL_LABELS = [
  '1–10',
  '11–20',
  '21–30',
  '31–40',
  '41–50',
  '51–60',
  '61–70',
  '71–80',
  '81–99',
];

export function HousieTicket({
  ticket,
  calledSet,
  daubedSet,
  winningCellKeys,
  currentNumber,
  previewMode = false,
  onCellTap,
}: HousieTicketProps) {
  return (
    <div className="w-full select-none">
      {/* Column Range Headers */}
      <div className="mb-1.5 grid grid-cols-9 gap-1 sm:gap-2">
        {COL_LABELS.map((label) => (
          <div
            key={label}
            className="text-center font-mono text-[10px] font-medium text-slate-500 tabular-nums sm:text-[11px]"
          >
            {label}
          </div>
        ))}
      </div>

      {/* 3x9 Grid */}
      <div className="space-y-1.5 sm:space-y-2">
        {ticket.map((row, rIdx) => (
          <div key={rIdx} className="grid grid-cols-9 gap-1 sm:gap-2">
            {row.map((cell, cIdx) => {
              if (cell === null) {
                return (
                  <div
                    key={`${rIdx}-${cIdx}-blank`}
                    aria-hidden="true"
                    className="flex min-h-[46px] sm:min-h-[56px] items-center justify-center rounded-xl border border-white/[0.04] bg-slate-950/35"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white/[0.07]" />
                  </div>
                );
              }

              const isCalled = calledSet.has(cell);
              const isDaubed = daubedSet.has(cell);
              const isCurrent = currentNumber === cell;
              const isWinningCell = winningCellKeys.has(`${rIdx}-${cIdx}`);

              return (
                <motion.button
                  key={`${rIdx}-${cIdx}-${cell}`}
                  type="button"
                  disabled={previewMode}
                  onClick={() => onCellTap(cell)}
                  whileTap={previewMode ? undefined : { scale: 0.9 }}
                  animate={isDaubed ? { scale: [1, 1.09, 1] } : { scale: 1 }}
                  transition={{
                    type: 'tween',
                    duration: 0.22,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  aria-label={`Number ${cell}${isDaubed ? ', daubed' : ''}${
                    isCalled ? ', called' : ''
                  }`}
                  className={`relative flex min-h-[46px] sm:min-h-[56px] items-center justify-center rounded-xl border font-display text-sm font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:text-lg ${
                    isWinningCell
                      ? 'border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_16px_-4px_rgba(245,158,11,0.5)]'
                      : isDaubed
                      ? 'border-emerald-400/80 bg-emerald-500/25 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]'
                      : isCurrent
                      ? 'border-amber-400/80 bg-amber-500/15 text-amber-200 ring-2 ring-amber-400/40'
                      : isCalled
                      ? 'border-emerald-400/45 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                      : 'border-white/[0.1] bg-slate-900/75 text-slate-100 hover:border-white/[0.22] hover:bg-white/[0.08]'
                  } ${previewMode ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <span>{cell}</span>
                  {isDaubed && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 600, damping: 22 }}
                      className={`absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full ${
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
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
