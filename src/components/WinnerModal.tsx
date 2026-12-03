import { motion, AnimatePresence } from 'motion/react';
import { Award, LogOut, RotateCcw, X } from 'lucide-react';
import { PublicRoomState, WinnerRecord } from '../types/game';

interface WinnerModalProps {
  winner: WinnerRecord | null;
  roomState: PublicRoomState;
  isHost: boolean;
  onDismiss: () => void;
  onPlayAgain: () => void;
  onEndGameForAll?: () => void;
}

export function WinnerModal({
  winner,
  roomState,
  isHost,
  onDismiss,
  onPlayAgain,
  onEndGameForAll,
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'var(--modal-backdrop)' }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="glass-surface relative w-full max-w-md rounded-3xl p-6 sm:p-8 text-center"
            style={{ backgroundColor: 'var(--surface-solid)' }}
          >
            {!isFinished && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Close winner announcement"
                className="theme-panel absolute right-4 top-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:opacity-80"
              >
                <X className="h-5 w-5" />
              </button>
            )}

            <div className="theme-secondary-box mx-auto flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg">
              <Award className="h-8 w-8" />
            </div>

            <p className="mt-4 text-xs font-bold uppercase tracking-wider theme-secondary-text">
              Verified Winner
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold theme-text sm:text-3xl">
              {winner
                ? `${winner.playerName} Wins ${winner.patternLabel}`
                : 'Round Complete'}
            </h2>
            {winner && (
              <p className="mt-2 text-sm theme-text-soft">
                {roomState.mode === 'SNAKES_LADDERS' ||
                roomState.mode === 'LUDO' ||
                roomState.mode === 'CANDY_LAND' ? (
                  <>
                    Won in{' '}
                    <span className="font-mono font-bold theme-accent-text tabular-nums">
                      {winner.callCountAtWin}
                    </span>{' '}
                    {winner.callCountAtWin === 1 ? 'move' : 'moves'}.
                  </>
                ) : (
                  <>
                    Verified on call{' '}
                    <span className="font-mono font-bold theme-accent-text tabular-nums">
                      #{winner.callCountAtWin}
                    </span>{' '}
                    against the room&apos;s called numbers.
                  </>
                )}
              </p>
            )}

            {/* Winners This Round */}
            {roomState.winners.length > 0 && (
              <div className="theme-panel mt-5 rounded-2xl p-3.5 text-left">
                <div className="text-xs font-bold theme-text-muted">
                  Winners This Round ({roomState.winners.length})
                </div>
                <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {roomState.winners.map((w) => (
                    <li
                      key={w.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-bold theme-text truncate">
                        {w.playerName}
                      </span>
                      <span className="theme-secondary-text font-semibold shrink-0">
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
                  className="theme-panel flex-1 min-h-[48px] rounded-2xl px-4 py-3 text-sm font-bold hover:opacity-85"
                >
                  Continue Match
                </button>
              )}

              {isHost ? (
                <>
                  <button
                    type="button"
                    onClick={onPlayAgain}
                    className="theme-cta flex flex-1 min-h-[48px] items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold hover:brightness-105"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Play Again</span>
                  </button>
                  {onEndGameForAll && (
                    <button
                      type="button"
                      onClick={onEndGameForAll}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-bold text-rose-500 transition-colors hover:bg-rose-500/25"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>End Game</span>
                    </button>
                  )}
                </>
              ) : (
                isFinished && (
                  <div className="theme-panel w-full rounded-2xl px-3 py-3 text-xs font-medium theme-text-muted">
                    Waiting for Host to start the next round or end the game…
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
