import { motion, AnimatePresence } from 'motion/react';
import { Award, RotateCcw, X } from 'lucide-react';
import { PublicRoomState, WinnerRecord } from '../types/game';

interface WinnerModalProps {
  winner: WinnerRecord | null;
  roomState: PublicRoomState;
  isHost: boolean;
  onDismiss: () => void;
  onPlayAgain: () => void;
}

export function WinnerModal({
  winner,
  roomState,
  isHost,
  onDismiss,
  onPlayAgain,
}: WinnerModalProps) {
  const isFinished = roomState.phase === 'FINISHED';
  const showModal = winner !== null || isFinished;

  return (
    <AnimatePresence>
      {showModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="glass-surface relative w-full max-w-md rounded-3xl border border-amber-400/35 p-6 sm:p-8 text-center"
          >
            {!isFinished && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Close winner announcement"
                className="absolute right-4 top-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            )}

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-400/25 to-rose-500/20 text-amber-300 shadow-[0_0_32px_-4px_rgba(245,158,11,0.5)]">
              <Award className="h-8 w-8" />
            </div>

            <p className="mt-4 text-xs font-semibold tracking-wider text-amber-300">
              Verified Winner
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {winner
                ? `${winner.playerName} Wins ${winner.patternLabel}`
                : 'Round Complete'}
            </h2>
            {winner && (
              <p className="mt-2 text-sm text-slate-300">
                Verified on call{' '}
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  #{winner.callCountAtWin}
                </span>{' '}
                against the authoritative called pool.
              </p>
            )}

            {/* Round Winners Ledger */}
            {roomState.winners.length > 0 && (
              <div className="mt-5 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-3.5 text-left">
                <div className="text-xs font-semibold text-slate-400">
                  Round Winners ({roomState.winners.length})
                </div>
                <ul className="mt-2 space-y-1.5">
                  {roomState.winners.map((w) => (
                    <li
                      key={w.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-white">
                        {w.playerName}
                      </span>
                      <span className="text-amber-300 font-medium">
                        {w.patternLabel} · #{w.callCountAtWin}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              {!isFinished && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="flex-1 min-h-[48px] rounded-2xl border border-white/[0.12] bg-white/[0.06] px-4 py-3 text-sm font-semibold text-white hover:bg-white/[0.12]"
                >
                  Continue Match
                </button>
              )}

              {isHost ? (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="flex flex-1 min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-105"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
              ) : (
                isFinished && (
                  <div className="w-full rounded-2xl border border-white/[0.08] bg-slate-950/50 py-3 text-xs text-slate-400">
                    Waiting for Host to start the next round…
                  </div>
                )
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
