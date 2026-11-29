import { Volume2, VolumeX, LogOut } from 'lucide-react';
import { PublicRoomState, MODE_CONFIGS } from '../types/game';

interface HeaderProps {
  roomState: PublicRoomState | null;
  myPlayerId: string | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLeaveRoom: () => void;
}

export function Header({
  roomState,
  myPlayerId,
  soundEnabled,
  onToggleSound,
  onLeaveRoom,
}: HeaderProps) {
  const activeTurnPlayer =
    roomState?.mode === 'BINGO_25' && roomState.phase === 'PLAYING'
      ? roomState.players.find((p) => p.id === roomState.activeTurnPlayerId)
      : null;
  const isMyTurn = Boolean(
    activeTurnPlayer && myPlayerId && activeTurnPlayer.id === myPlayerId
  );

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0F19]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 py-3 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          VelvetCall
        </span>

        {/* Zone 2: Unboxed contextual metadata */}
        <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-slate-400 truncate min-w-0">
          {activeTurnPlayer ? (
            <>
              <span
                className={`font-semibold truncate ${
                  isMyTurn ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {isMyTurn ? 'Turn: You' : `Turn: ${activeTurnPlayer.name}`}
              </span>
              <span className="hidden md:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden md:inline font-mono text-slate-300 tabular-nums">
                {roomState?.roomId}
              </span>
              <span className="hidden md:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden md:inline tabular-nums">
                Round {roomState?.roundNumber}
              </span>
            </>
          ) : roomState ? (
            <div className="hidden md:flex items-center gap-2.5 truncate">
              <span className="text-slate-200 truncate max-w-[200px]">
                {roomState.roomName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {roomState.roomId}
              </span>
              <span aria-hidden="true">·</span>
              <span>{MODE_CONFIGS[roomState.mode].shortLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Round {roomState.roundNumber}</span>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2.5">
              <span>Peer-to-Peer WebRTC</span>
              <span aria-hidden="true">·</span>
              <span>Bingo 25 &amp; Housie 99</span>
              <span aria-hidden="true">·</span>
              <span>Zero Servers</span>
            </div>
          )}
        </div>

        {/* Zone 3: Primary actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] px-3 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 whitespace-nowrap shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
            <span className="ml-2 hidden sm:inline">
              {soundEnabled ? 'Sound On' : 'Muted'}
            </span>
          </button>

          {roomState && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4" />
              <span>Leave</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
