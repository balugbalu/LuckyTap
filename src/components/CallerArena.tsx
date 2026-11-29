import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Dices,
  Hand,
  Timer,
  Users,
} from 'lucide-react';
import { MODE_CONFIGS, PublicRoomState } from '../types/game';

interface CallerArenaProps {
  roomState: PublicRoomState;
  myPlayerId: string;
  isHost: boolean;
  onDrawHousieNumber: () => void;
  onSetAutoDraw: (seconds: number) => void;
}

export function CallerArena({
  roomState,
  myPlayerId,
  isHost,
  onDrawHousieNumber,
  onSetAutoDraw,
}: CallerArenaProps) {
  const [showMasterBoard, setShowMasterBoard] = useState(false);

  const cfg = MODE_CONFIGS[roomState.mode];
  const calledSet = new Set(roomState.calledNumbers);
  const recentCalls = [...roomState.calledNumbers].slice(-6).reverse();
  const remainingCount = cfg.maxNumber - roomState.calledNumbers.length;

  const activePlayer = roomState.players.find(
    (p) => p.id === roomState.activeTurnPlayerId
  );
  const isMyTurn =
    roomState.mode === 'BINGO_25' &&
    roomState.phase === 'PLAYING' &&
    roomState.activeTurnPlayerId === myPlayerId;

  return (
    <section className="glass-surface rounded-3xl p-5 sm:p-6">
      {/* Top Spotlight: Current Called Number & Recent History */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="theme-secondary-box relative flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl shadow-lg">
            <AnimatePresence mode="popLayout">
              {roomState.currentNumber !== null ? (
                <motion.span
                  key={roomState.currentNumber}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                  className="font-display text-4xl font-extrabold tabular-nums"
                >
                  {roomState.currentNumber}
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
              Current Called Number ·{' '}
              <span className="font-mono font-bold theme-text tabular-nums">
                {roomState.calledNumbers.length}/{cfg.maxNumber}
              </span>
            </div>
            <div className="mt-1 font-display text-xl font-bold theme-text">
              {roomState.currentNumber !== null
                ? `Number ${roomState.currentNumber}`
                : 'Waiting for First Number'}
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

        {/* Mode-specific primary status / action */}
        {roomState.mode === 'HOUSIE_99' && (
          <div className="flex flex-col gap-2.5 sm:items-end">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={onDrawHousieNumber}
                  disabled={
                    roomState.phase !== 'PLAYING' || remainingCount === 0
                  }
                  className="theme-cta inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl px-6 py-3 text-sm font-bold transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Dices className="h-5 w-5" />
                  <span>
                    {remainingCount === 0
                      ? 'All 99 Drawn'
                      : 'Draw Random Number (1–99)'}
                  </span>
                </button>

                {/* Auto-Draw Interval Controls */}
                <div className="theme-panel flex items-center gap-1.5 rounded-xl p-1">
                  <span className="flex items-center gap-1 px-2 text-xs theme-text-muted">
                    <Timer className="h-3.5 w-3.5" />
                    Auto
                  </span>
                  {[0, 5, 8, 12].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={roomState.phase !== 'PLAYING'}
                      onClick={() => onSetAutoDraw(sec)}
                      className={`min-h-[34px] rounded-lg px-2.5 font-mono text-xs font-bold transition-colors ${
                        roomState.autoDrawIntervalSec === sec
                          ? 'theme-cta'
                          : 'theme-text hover:opacity-80'
                      }`}
                    >
                      {sec === 0 ? 'Off' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="theme-panel rounded-2xl px-4 py-3 text-right">
                <div className="text-xs font-bold theme-text">
                  Host Draws Numbers
                </div>
                <div className="mt-0.5 text-xs theme-text-muted">
                  {roomState.autoDrawIntervalSec > 0
                    ? `Drawing automatically every ${roomState.autoDrawIntervalSec}s`
                    : `${remainingCount} numbers left`}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode 1: Bingo 25 Turn Spotlight & Round-Robin Order */}
      {roomState.mode === 'BINGO_25' && (
        <div
          className="mt-5 border-t pt-4 space-y-3"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${
              roomState.phase === 'FINISHED'
                ? 'theme-secondary-box'
                : isMyTurn
                ? 'theme-accent-box'
                : 'theme-secondary-box'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isMyTurn ? 'theme-cta' : 'theme-panel'
                }`}
              >
                {isMyTurn ? (
                  <Hand className="h-5 w-5" />
                ) : (
                  <Users className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="font-display text-sm font-extrabold theme-text sm:text-base">
                  {roomState.phase === 'FINISHED'
                    ? 'Round Complete'
                    : isMyTurn
                    ? 'Your Turn to Pick'
                    : `${activePlayer?.name || 'Player'}'s Turn to Pick`}
                </div>
                <div className="text-xs theme-text-soft">
                  {roomState.phase === 'FINISHED'
                    ? 'All numbers locked'
                    : isMyTurn
                    ? 'Tap any uncalled number on your 5×5 ticket below'
                    : `Waiting for ${activePlayer?.name || 'active player'} to choose a number`}
                </div>
              </div>
            </div>
            <span className="text-xs font-mono font-bold theme-text tabular-nums">
              {remainingCount} left
            </span>
          </div>

          {/* Round-Robin Turn Order Strip */}
          {roomState.phase === 'PLAYING' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="theme-text-muted font-medium mr-1">
                Turn order:
              </span>
              {roomState.players
                .filter((p) => p.connected)
                .map((p, idx, arr) => {
                  const isCurrent = p.id === roomState.activeTurnPlayerId;
                  const activeIdx = arr.findIndex(
                    (pl) => pl.id === roomState.activeTurnPlayerId
                  );
                  const isNext =
                    arr.length > 1 &&
                    activeIdx >= 0 &&
                    idx === (activeIdx + 1) % arr.length;
                  const isSelf = p.id === myPlayerId;

                  return (
                    <div
                      key={p.id}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 font-semibold ${
                        isCurrent
                          ? isSelf
                            ? 'theme-accent-box font-bold'
                            : 'theme-secondary-box font-bold'
                          : 'theme-panel theme-text-muted'
                      }`}
                    >
                      <span className="font-mono text-[11px] tabular-nums opacity-75">
                        {idx + 1}.
                      </span>
                      <span>{isSelf ? `${p.name} (You)` : p.name}</span>
                      {isCurrent && (
                        <span className="text-[11px] font-bold">· Picking</span>
                      )}
                      {!isCurrent && isNext && (
                        <span className="text-[11px] opacity-75">· Next</span>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Housie 99 Master Call Board Toggle */}
      {roomState.mode === 'HOUSIE_99' && (
        <div
          className="mt-5 border-t pt-4"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <button
            type="button"
            onClick={() => setShowMasterBoard((v) => !v)}
            className="theme-panel flex w-full min-h-[44px] items-center justify-between rounded-xl px-4 py-2 text-xs font-bold transition-opacity hover:opacity-85"
          >
            <span>
              All Numbers (1–99) · {roomState.calledNumbers.length} Called
            </span>
            {showMasterBoard ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showMasterBoard && (
            <div className="mt-3 grid grid-cols-10 gap-1 sm:gap-1.5">
              {Array.from({ length: 99 }, (_, i) => i + 1).map((num) => {
                const isCalled = calledSet.has(num);
                const isCurrent = roomState.currentNumber === num;
                return (
                  <div
                    key={num}
                    className={`flex h-8 items-center justify-center rounded-lg border font-mono text-xs font-bold tabular-nums ${
                      isCurrent
                        ? 'theme-secondary-box'
                        : isCalled
                        ? 'theme-accent-box'
                        : 'theme-panel opacity-50'
                    }`}
                  >
                    {num}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
