import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { BingoTicket as BingoTicketType } from '../types/game';

interface BingoTicketProps {
  ticket: BingoTicketType;
  calledSet: Set<number>;
  daubedSet: Set<number>;
  winningCellKeys: Set<string>;
  currentNumber: number | null;
  canPickUncalled?: boolean;
  previewMode?: boolean;
  onCellTap: (num: number) => void;
}

export function BingoTicket({
  ticket,
  calledSet,
  daubedSet,
  winningCellKeys,
  currentNumber,
  canPickUncalled = false,
  previewMode = false,
  onCellTap,
}: BingoTicketProps) {
  return (
    <div className="mx-auto w-full max-w-md select-none">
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
                animate={
                  isDaubed
                    ? { scale: [1, 1.09, 1] }
                    : { scale: 1 }
                }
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
    </div>
  );
}
