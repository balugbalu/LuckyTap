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
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl border border-amber-400/40 bg-gradient-to-br from-amber-400/20 via-slate-900/80 to-emerald-500/15 shadow-[0_0_32px_-8px_rgba(245,158,11,0.45)]">
            <AnimatePresence mode="popLayout">
              {roomState.currentNumber !== null ? (
                <motion.span
                  key={roomState.currentNumber}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                  className="font-display text-4xl font-extrabold text-amber-300 tabular-nums"
                >
                  {roomState.currentNumber}
                </motion.span>
              ) : (
                <span className="font-display text-2xl font-bold text-slate-600">
                  —
                </span>
              )}
            </AnimatePresence>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-400">
              Current Called Number ·{' '}
              <span className="font-mono text-slate-200 tabular-nums">
                {roomState.calledNumbers.length}/{cfg.maxNumber}
              </span>
            </div>
            <div className="mt-1 font-display text-xl font-bold text-white">
              {roomState.currentNumber !== null
                ? `Number ${roomState.currentNumber}`
                : 'Awaiting First Number'}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-1">Recent:</span>
              {recentCalls.length === 0 ? (
                <span className="text-xs text-slate-500">None yet</span>
              ) : (
                recentCalls.map((n, idx) => (
                  <span
                    key={n}
                    className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 font-mono text-xs font-semibold tabular-nums ${
                      idx === 0
                        ? 'border border-amber-400/50 bg-amber-400/15 text-amber-200'
                        : 'border border-white/[0.08] bg-white/[0.04] text-slate-300'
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
                  className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Dices className="h-5 w-5" />
                  <span>
                    {remainingCount === 0
                      ? 'All 99 Drawn'
                      : 'Draw Random Number (1–99)'}
                  </span>
                </button>

                {/* Auto-Draw Interval Controls */}
                <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-slate-950/60 p-1">
                  <span className="flex items-center gap-1 px-2 text-xs text-slate-400">
                    <Timer className="h-3.5 w-3.5" />
                    Auto
                  </span>
                  {[0, 5, 8, 12].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={roomState.phase !== 'PLAYING'}
                      onClick={() => onSetAutoDraw(sec)}
                      className={`min-h-[34px] rounded-lg px-2.5 font-mono text-xs font-semibold transition-colors ${
                        roomState.autoDrawIntervalSec === sec
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:bg-white/[0.06]'
                      }`}
                    >
                      {sec === 0 ? 'Off' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-white/[0.08] bg-slate-950/50 px-4 py-3 text-right">
                <div className="text-xs font-semibold text-slate-200">
                  Blind Host Draw Mode
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {roomState.autoDrawIntervalSec > 0
                    ? `Auto-drawing every ${roomState.autoDrawIntervalSec}s`
                    : `${remainingCount} numbers remaining in pool`}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode 1: Bingo 25 Turn Spotlight & Round-Robin Order */}
      {roomState.mode === 'BINGO_25' && (
        <div className="mt-5 border-t border-white/[0.08] pt-4 space-y-3">
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${
              roomState.phase === 'FINISHED'
                ? 'border-amber-400/35 bg-amber-500/10'
                : isMyTurn
                ? 'border-emerald-400/60 bg-emerald-500/18 shadow-[0_0_24px_-6px_rgba(16,185,129,0.45)]'
                : 'border-amber-400/40 bg-amber-500/10'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  roomState.phase === 'FINISHED'
                    ? 'bg-amber-400/20 text-amber-300'
                    : isMyTurn
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-amber-400/20 text-amber-300'
                }`}
              >
                {isMyTurn ? (
                  <Hand className="h-5 w-5" />
                ) : (
                  <Users className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="font-display text-sm font-extrabold text-white sm:text-base">
                  {roomState.phase === 'FINISHED'
                    ? 'Round Complete'
                    : isMyTurn
                    ? 'Your Turn to Pick'
                    : `${activePlayer?.name || 'Player'}'s Turn to Pick`}
                </div>
                <div className="text-xs text-slate-300">
                  {roomState.phase === 'FINISHED'
                    ? 'All numbers locked'
                    : isMyTurn
                    ? 'Tap any uncalled number on your 5×5 ticket below'
                    : `Waiting for ${activePlayer?.name || 'active player'} to choose a number`}
                </div>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-200 tabular-nums">
              {remainingCount} left
            </span>
          </div>

          {/* Round-Robin Turn Order Strip */}
          {roomState.phase === 'PLAYING' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium mr-1">Turn order:</span>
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
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 font-medium ${
                        isCurrent
                          ? isSelf
                            ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200 font-bold'
                            : 'border-amber-400/70 bg-amber-500/20 text-amber-200 font-bold'
                          : 'border-white/[0.08] bg-slate-950/50 text-slate-400'
                      }`}
                    >
                      <span className="font-mono text-[11px] tabular-nums opacity-70">
                        {idx + 1}.
                      </span>
                      <span>{isSelf ? `${p.name} (You)` : p.name}</span>
                      {isCurrent && (
                        <span className="text-[11px] font-semibold">
                          · Picking
                        </span>
                      )}
                      {!isCurrent && isNext && (
                        <span className="text-[11px] text-slate-500">
                          · Next
                        </span>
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
        <div className="mt-5 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={() => setShowMasterBoard((v) => !v)}
            className="flex w-full min-h-[44px] items-center justify-between rounded-xl border border-white/[0.08] bg-slate-950/45 px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.06]"
          >
            <span>
              Master Call Board (1–99) · {roomState.calledNumbers.length} Called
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
                    className={`flex h-8 items-center justify-center rounded-lg font-mono text-xs font-semibold tabular-nums ${
                      isCurrent
                        ? 'border border-amber-400 bg-amber-400/25 text-amber-200'
                        : isCalled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-950/50 text-slate-600 border border-white/[0.04]'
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
