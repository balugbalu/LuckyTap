import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  LogOut,
  Palette,
  Pencil,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  MODE_CONFIGS,
  PublicRoomState,
  SharedThemePayload,
} from '../types/game';
import {
  AppThemeId,
  CustomThemeConfig,
  DEFAULT_CUSTOM_THEME,
  THEME_OPTIONS,
} from '../types/theme';
import { soundEngine } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  roomState: PublicRoomState | null;
  myPlayerId: string | null;
  soloModeLabel?: string | null;
  soundEnabled: boolean;
  theme: AppThemeId;
  customTheme: CustomThemeConfig | null;
  sharedRoomThemes?: SharedThemePayload[];
  onChangeTheme: (theme: AppThemeId) => void;
  onOpenCustomTheme: () => void;
  onShareThemeToRoom?: (theme: CustomThemeConfig) => void;
  onApplySharedTheme?: (theme: CustomThemeConfig) => void;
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
  customTheme,
  sharedRoomThemes = [],
  onChangeTheme,
  onOpenCustomTheme,
  onShareThemeToRoom,
  onApplySharedTheme,
  onToggleSound,
  onLeaveRoom,
  onExitSolo,
}: HeaderProps) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [pendingLeaveConfirm, setPendingLeaveConfirm] = useState<
    'ONLINE' | 'SOLO' | null
  >(null);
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

  const currentBuiltInOption =
    THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];
  const activeCustom = customTheme ?? DEFAULT_CUSTOM_THEME;
  const currentThemeImageUrl =
    theme === 'custom'
      ? activeCustom.imageDataUrl
      : currentBuiltInOption.imageUrl;
  const currentThemeSwatch: [string, string] =
    theme === 'custom'
      ? [activeCustom.backgroundColor, activeCustom.accentColor]
      : [currentBuiltInOption.swatch[0], currentBuiltInOption.swatch[1]];
  const currentThemeShortLabel =
    theme === 'custom' ? activeCustom.name : currentBuiltInOption.shortLabel;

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
          LuckyTap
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

        {/* Zone 3: Install App (Mobile), Theme Selector, Sound, Leave */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton isColoredDarkHeader={isColoredDarkHeader} />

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
              {currentThemeImageUrl ? (
                <img
                  src={currentThemeImageUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-md object-cover border border-white/30 shrink-0"
                />
              ) : (
                <span className="flex items-center -space-x-1 shrink-0">
                  {currentThemeSwatch.map((hex, i) => (
                    <span
                      key={i}
                      className="h-3 w-3 rounded-full border border-black/30"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              )}
              <span className="max-w-[110px] truncate">
                {currentThemeShortLabel}
              </span>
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
                          soundEngine.setTheme(opt.id, opt.isLight);
                          soundEngine.playThemeSwitch();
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

                  {customTheme && (
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={theme === 'custom'}
                      onClick={() => {
                        soundEngine.setTheme('custom', customTheme.isLight);
                        soundEngine.playThemeSwitch();
                        onChangeTheme('custom');
                        setThemeMenuOpen(false);
                      }}
                      className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                        theme === 'custom'
                          ? 'theme-accent-box'
                          : 'theme-text hover:opacity-85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {customTheme.imageDataUrl ? (
                          <img
                            src={customTheme.imageDataUrl}
                            alt={customTheme.name}
                            referrerPolicy="no-referrer"
                            className="h-7 w-10 rounded-lg object-cover border border-black/20 shrink-0"
                          />
                        ) : (
                          <span
                            className="flex h-7 w-10 items-center justify-center -space-x-1 rounded-lg border border-white/15 shrink-0"
                            style={{ backgroundColor: customTheme.backgroundColor }}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-black/25"
                              style={{ backgroundColor: customTheme.accentColor }}
                            />
                            <span
                              className="h-3 w-3 rounded-full border border-black/25"
                              style={{ backgroundColor: customTheme.secondaryColor }}
                            />
                          </span>
                        )}
                        <span className="truncate">{customTheme.name}</span>
                      </div>
                      {theme === 'custom' && (
                        <Check className="h-3.5 w-3.5 shrink-0" />
                      )}
                    </button>
                  )}
                </div>

                {sharedRoomThemes.length > 0 && onApplySharedTheme && (
                  <div
                    className="mt-2 border-t pt-2"
                    style={{ borderColor: 'var(--surface-border)' }}
                  >
                    <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider theme-text-muted">
                      Shared in Room
                    </div>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {sharedRoomThemes.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onApplySharedTheme(item.theme);
                            setThemeMenuOpen(false);
                          }}
                          className="flex w-full min-h-[42px] items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold theme-text hover:opacity-85"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {item.theme.imageDataUrl ? (
                              <img
                                src={item.theme.imageDataUrl}
                                alt={item.theme.name}
                                referrerPolicy="no-referrer"
                                className="h-7 w-10 rounded-lg object-cover border border-black/20 shrink-0"
                              />
                            ) : (
                              <span
                                className="flex h-7 w-10 items-center justify-center -space-x-1 rounded-lg border border-white/15 shrink-0"
                                style={{
                                  backgroundColor: item.theme.backgroundColor,
                                }}
                              >
                                <span
                                  className="h-3 w-3 rounded-full border border-black/25"
                                  style={{
                                    backgroundColor: item.theme.accentColor,
                                  }}
                                />
                                <span
                                  className="h-3 w-3 rounded-full border border-black/25"
                                  style={{
                                    backgroundColor: item.theme.secondaryColor,
                                  }}
                                />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="truncate leading-tight">
                                {item.theme.name}
                              </div>
                              <div className="text-[10px] theme-text-muted truncate">
                                by {item.senderName}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold theme-accent-text shrink-0">
                            Apply
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  className="mt-2 border-t pt-2 space-y-1.5"
                  style={{ borderColor: 'var(--surface-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setThemeMenuOpen(false);
                      onOpenCustomTheme();
                    }}
                    className="theme-accent-box flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition-opacity hover:opacity-90"
                  >
                    {customTheme ? (
                      <>
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit / Share My Theme</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Create &amp; Share Theme</span>
                      </>
                    )}
                  </button>

                  {roomState && customTheme && onShareThemeToRoom && (
                    <button
                      type="button"
                      onClick={() => {
                        onShareThemeToRoom(customTheme);
                        setThemeMenuOpen(false);
                      }}
                      className="theme-secondary-box flex w-full min-h-[38px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition-opacity hover:opacity-90"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Share With Room</span>
                    </button>
                  )}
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
              onClick={() => {
                if (roomState.phase === 'PLAYING') {
                  setPendingLeaveConfirm('ONLINE');
                } else {
                  onLeaveRoom();
                }
              }}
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
              onClick={() => setPendingLeaveConfirm('SOLO')}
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

      {/* Confirmation Modal for Leaving Active Game */}
      {pendingLeaveConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm leave game"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'var(--modal-backdrop)' }}
        >
          <div
            className="glass-surface relative w-full max-w-sm rounded-3xl p-6 text-center"
            style={{ backgroundColor: 'var(--surface-solid)' }}
          >
            <button
              type="button"
              onClick={() => setPendingLeaveConfirm(null)}
              aria-label="Cancel"
              className="theme-panel absolute right-4 top-4 inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:opacity-80"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="theme-secondary-box mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h2 className="mt-4 font-display text-lg font-extrabold theme-text">
              {pendingLeaveConfirm === 'ONLINE'
                ? 'Leave Current Match?'
                : 'Exit Paper Ticket?'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed theme-text-soft">
              {pendingLeaveConfirm === 'ONLINE'
                ? 'A game is currently in progress. Leaving now will disconnect you from the table.'
                : 'Going back to the home screen will discard your current ticket and marked numbers.'}
            </p>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingLeaveConfirm(null)}
                className="theme-panel flex-1 min-h-[46px] rounded-2xl px-4 text-xs font-bold hover:opacity-85"
              >
                Stay in Game
              </button>
              <button
                type="button"
                onClick={() => {
                  const kind = pendingLeaveConfirm;
                  setPendingLeaveConfirm(null);
                  if (kind === 'ONLINE') {
                    onLeaveRoom();
                  } else if (onExitSolo) {
                    onExitSolo();
                  }
                }}
                className="theme-cta flex-1 min-h-[46px] rounded-2xl px-4 text-xs font-bold hover:brightness-105"
              >
                Yes, Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
