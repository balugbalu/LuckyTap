import { useEffect, useRef, useState } from 'react';
import { Check, LogOut, Palette, Volume2, VolumeX } from 'lucide-react';
import { MODE_CONFIGS, PublicRoomState } from '../types/game';
import { AppThemeId, THEME_OPTIONS } from '../types/theme';

interface HeaderProps {
  roomState: PublicRoomState | null;
  myPlayerId: string | null;
  soloModeLabel?: string | null;
  soundEnabled: boolean;
  theme: AppThemeId;
  onChangeTheme: (theme: AppThemeId) => void;
  onToggleSound: () => void;
  onLeaveRoom: () => void;
  onExitSolo?: () => void;
}

export function Header({
  roomState,
  myPlayerId,
  soloModeLabel = null,
  soundEnabled,
  theme,
  onChangeTheme,
  onToggleSound,
  onLeaveRoom,
  onExitSolo,
}: HeaderProps) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [themeMenuOpen]);

  const activeTurnPlayer =
    roomState?.mode === 'BINGO_25' && roomState.phase === 'PLAYING'
      ? roomState.players.find((p) => p.id === roomState.activeTurnPlayerId)
      : null;
  const isMyTurn = Boolean(
    activeTurnPlayer && myPlayerId && activeTurnPlayer.id === myPlayerId
  );

  const currentThemeOption =
    THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];

  const isColoredDarkHeader = theme === 'mario' || theme === 'airlines';

  return (
    <header className="theme-header sticky top-0 z-40 border-b backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-6 px-4 py-3 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <span
          className={`font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 ${
            isColoredDarkHeader ? 'text-white' : 'theme-text'
          }`}
        >
          VelvetCall
        </span>

        {/* Zone 2: Unboxed contextual metadata */}
        <div
          className={`flex items-center justify-center gap-2.5 text-xs font-medium truncate min-w-0 ${
            isColoredDarkHeader ? 'text-white/85' : 'theme-text-muted'
          }`}
        >
          {activeTurnPlayer ? (
            <>
              <span
                className={`font-semibold truncate ${
                  isColoredDarkHeader
                    ? isMyTurn
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                    : isMyTurn
                    ? 'theme-accent-text'
                    : 'theme-secondary-text'
                }`}
              >
                {isMyTurn ? 'Turn: You' : `Turn: ${activeTurnPlayer.name}`}
              </span>
              <span className="hidden md:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden md:inline font-mono tabular-nums">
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
              <span
                className={`font-semibold truncate max-w-[200px] ${
                  isColoredDarkHeader ? 'text-white' : 'theme-text'
                }`}
              >
                {roomState.roomName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold tabular-nums">
                {roomState.roomId}
              </span>
              <span aria-hidden="true">·</span>
              <span>{MODE_CONFIGS[roomState.mode].shortLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Round {roomState.roundNumber}</span>
            </div>
          ) : soloModeLabel ? (
            <div className="hidden md:flex items-center gap-2.5">
              <span>Paper Ticket Mode</span>
              <span aria-hidden="true">·</span>
              <span>{soloModeLabel}</span>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2.5">
              <span>Direct Multiplayer</span>
              <span aria-hidden="true">·</span>
              <span>Bingo 25 &amp; Housie 99</span>
              <span aria-hidden="true">·</span>
              <span>No Sign-Up Needed</span>
            </div>
          )}
        </div>

        {/* Zone 3: Theme Selector, Sound, Leave */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Theme Picker — always clearly labeled with Palette icon + color dots */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setThemeMenuOpen((o) => !o)}
              aria-expanded={themeMenuOpen}
              aria-label="Choose your theme"
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                isColoredDarkHeader
                  ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                  : 'theme-panel hover:opacity-90'
              }`}
            >
              <Palette className="h-4 w-4 shrink-0" />
              {currentThemeOption.imageUrl ? (
                <img
                  src={currentThemeOption.imageUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-md object-cover border border-white/30 shrink-0"
                />
              ) : (
                <span className="flex items-center -space-x-1 shrink-0">
                  {currentThemeOption.swatch.slice(0, 2).map((hex, i) => (
                    <span
                      key={i}
                      className="h-3 w-3 rounded-full border border-black/30"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              )}
              <span>{currentThemeOption.shortLabel}</span>
            </button>

            {themeMenuOpen && (
              <div
                role="menu"
                aria-label="Select Personal Theme"
                className="glass-surface absolute right-0 mt-2 w-64 rounded-2xl p-2 shadow-2xl z-50"
                style={{ backgroundColor: 'var(--surface-solid)' }}
              >
                <div className="px-2.5 py-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider theme-text">
                    Your Theme
                  </div>
                  <div className="text-[10px] theme-text-muted">
                    Only changes your own screen
                  </div>
                </div>
                <div className="mt-1 space-y-1">
                  {THEME_OPTIONS.map((opt) => {
                    const active = opt.id === theme;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          onChangeTheme(opt.id);
                          setThemeMenuOpen(false);
                        }}
                        className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                          active
                            ? 'theme-accent-box'
                            : 'theme-text hover:opacity-85'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {opt.imageUrl ? (
                            <img
                              src={opt.imageUrl}
                              alt={opt.label}
                              referrerPolicy="no-referrer"
                              className="h-7 w-10 rounded-lg object-cover border border-black/20 shrink-0"
                            />
                          ) : (
                            <span
                              className="flex h-7 w-10 items-center justify-center -space-x-1 rounded-lg border border-white/15 shrink-0"
                              style={{ backgroundColor: opt.swatch[0] }}
                            >
                              {opt.swatch.slice(1).map((hex, i) => (
                                <span
                                  key={i}
                                  className="h-3 w-3 rounded-full border border-black/25"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </span>
                          )}
                          <span className="truncate">{opt.label}</span>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isColoredDarkHeader
                ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                : 'theme-panel hover:opacity-90'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 shrink-0" />
            ) : (
              <VolumeX className="h-4 w-4 shrink-0 opacity-60" />
            )}
            <span className="ml-2 hidden sm:inline">
              {soundEnabled ? 'Sound On' : 'Muted'}
            </span>
          </button>

          {roomState && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-500 transition-colors hover:bg-rose-500/25 whitespace-nowrap shrink-0"
              style={
                isColoredDarkHeader
                  ? { color: '#FECDD3', borderColor: 'rgba(255,255,255,0.3)' }
                  : undefined
              }
            >
              <LogOut className="h-4 w-4" />
              <span>Leave</span>
            </button>
          )}

          {!roomState && soloModeLabel && onExitSolo && (
            <button
              type="button"
              onClick={onExitSolo}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-500 transition-colors hover:bg-rose-500/25 whitespace-nowrap shrink-0"
              style={
                isColoredDarkHeader
                  ? { color: '#FECDD3', borderColor: 'rgba(255,255,255,0.3)' }
                  : undefined
              }
            >
              <LogOut className="h-4 w-4" />
              <span>Exit</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
