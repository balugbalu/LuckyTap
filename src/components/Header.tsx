import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronUp,
  Dices,
  EyeOff,
  Grid3X3,
  Hash,
  Info,
  LogOut,
  Palette,
  PanelBottom,
  PanelTop,
  Pencil,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Smartphone,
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
import { SignalingStatus } from '../hooks/usePeerRoom';
import { soundEngine } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

export type NavPosition = 'bottom' | 'top';

export interface NavPrefs {
  position: NavPosition;
  autoTuckInGame: boolean;
}

interface HeaderProps {
  roomState: PublicRoomState | null;
  myPlayerId: string | null;
  isHost?: boolean;
  signalingStatus?: SignalingStatus;
  onReconnectHost?: () => void;
  soloModeLabel?: string | null;
  soundEnabled: boolean;
  theme: AppThemeId;
  customTheme: CustomThemeConfig | null;
  sharedRoomThemes?: SharedThemePayload[];
  navPrefs: NavPrefs;
  dockTucked: boolean;
  inActiveGame?: boolean;
  onChangeNavPrefs: (next: NavPrefs) => void;
  onSetDockTucked: (tucked: boolean) => void;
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
  isHost = false,
  signalingStatus = 'connected',
  onReconnectHost,
  soloModeLabel = null,
  soundEnabled,
  theme,
  customTheme,
  sharedRoomThemes = [],
  navPrefs,
  dockTucked,
  inActiveGame = false,
  onChangeNavPrefs,
  onSetDockTucked,
  onChangeTheme,
  onOpenCustomTheme,
  onShareThemeToRoom,
  onApplySharedTheme,
  onToggleSound,
  onLeaveRoom,
  onExitSolo,
}: HeaderProps) {
  const [openMenu, setOpenMenu] = useState<'THEME' | 'BAR_PREFS' | null>(null);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [pendingLeaveConfirm, setPendingLeaveConfirm] = useState<
    'ONLINE' | 'SOLO' | null
  >(null);
  const menuScopeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        menuScopeRef.current &&
        !menuScopeRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  const activeTurnPlayer =
    roomState &&
    roomState.mode !== 'HOUSIE_99' &&
    roomState.phase === 'PLAYING' &&
    roomState.activeTurnPlayerId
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

  const isLightGlass =
    theme === 'custom' ? activeCustom.isLight : currentBuiltInOption.isLight;
  const isColoredDarkHeader = theme === 'mario' || theme === 'airlines';
  const isBottomDock = navPrefs.position === 'bottom';

  const handleLeaveAction = () => {
    setOpenMenu(null);
    if (roomState) {
      if (!isHost) return;
      setPendingLeaveConfirm('ONLINE');
    } else if (soloModeLabel && onExitSolo) {
      setPendingLeaveConfirm('SOLO');
    }
  };

  const renderThemeMenuContent = (direction: 'up' | 'down') => (
    <div
      role="menu"
      aria-label="Select Theme"
      className={
        direction === 'up'
          ? 'apple-glass-dock absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-[min(92vw,296px)] max-h-[68vh] overflow-y-auto rounded-3xl p-2.5 shadow-2xl z-50'
          : 'glass-surface absolute right-0 mt-2 w-64 max-h-[75vh] overflow-y-auto rounded-2xl p-2 shadow-2xl z-50'
      }
      data-light-glass={isLightGlass ? 'true' : 'false'}
      style={
        direction === 'down'
          ? { backgroundColor: 'var(--surface-solid)' }
          : undefined
      }
    >
      <div className="space-y-1">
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
                setOpenMenu(null);
              }}
              className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                active ? 'theme-accent-box' : 'theme-text hover:bg-white/10'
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
              setOpenMenu(null);
            }}
            className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
              theme === 'custom'
                ? 'theme-accent-box'
                : 'theme-text hover:bg-white/10'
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
            {theme === 'custom' && <Check className="h-3.5 w-3.5 shrink-0" />}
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
                  setOpenMenu(null);
                }}
                className="flex w-full min-h-[42px] items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 text-left text-xs font-semibold theme-text hover:bg-white/10"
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
            setOpenMenu(null);
            onOpenCustomTheme();
          }}
          className="theme-accent-box flex w-full min-h-[40px] items-center justify-center gap-2 rounded-2xl px-3 text-xs font-bold transition-opacity hover:opacity-90"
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
              setOpenMenu(null);
            }}
            className="theme-secondary-box flex w-full min-h-[38px] items-center justify-center gap-2 rounded-2xl px-3 text-xs font-bold transition-opacity hover:opacity-90"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Share With Room</span>
          </button>
        )}
      </div>
    </div>
  );

  const renderBarPrefsMenu = (direction: 'up' | 'down') => (
    <div
      role="dialog"
      aria-label="Bar Preferences"
      className={
        direction === 'up'
          ? 'apple-glass-dock absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-[min(92vw,288px)] rounded-3xl p-3.5 shadow-2xl z-50 space-y-3'
          : 'glass-surface absolute right-0 mt-2 w-72 rounded-2xl p-3.5 shadow-2xl z-50 space-y-3'
      }
      data-light-glass={isLightGlass ? 'true' : 'false'}
      style={
        direction === 'down'
          ? { backgroundColor: 'var(--surface-solid)' }
          : undefined
      }
    >
      <div>
        <div className="text-xs font-bold theme-text">Menu Bar Placement</div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onChangeNavPrefs({ ...navPrefs, position: 'bottom' });
              onSetDockTucked(false);
              setOpenMenu(null);
            }}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-all ${
              navPrefs.position === 'bottom' ? 'theme-accent-box' : 'theme-panel'
            }`}
          >
            <PanelBottom className="h-3.5 w-3.5 shrink-0" />
            <span>Bottom Glass</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeNavPrefs({ ...navPrefs, position: 'top' });
              onSetDockTucked(false);
              setOpenMenu(null);
            }}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-all ${
              navPrefs.position === 'top' ? 'theme-accent-box' : 'theme-panel'
            }`}
          >
            <PanelTop className="h-3.5 w-3.5 shrink-0" />
            <span>Top Bar</span>
          </button>
        </div>
      </div>

      {navPrefs.position === 'bottom' && (
        <div
          className="border-t pt-2.5 space-y-2"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <div className="text-xs font-bold theme-text">Show Dock</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                onChangeNavPrefs({ ...navPrefs, autoTuckInGame: false });
                setOpenMenu(null);
              }}
              className={`min-h-[38px] rounded-xl border px-2 text-[11px] font-bold transition-all ${
                !navPrefs.autoTuckInGame ? 'theme-accent-box' : 'theme-panel'
              }`}
            >
              Always Show
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeNavPrefs({ ...navPrefs, autoTuckInGame: true });
                setOpenMenu(null);
              }}
              className={`min-h-[38px] rounded-xl border px-2 text-[11px] font-bold transition-all ${
                navPrefs.autoTuckInGame ? 'theme-accent-box' : 'theme-panel'
              }`}
            >
              Auto-Hide in Game
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onSetDockTucked(true);
            }}
            className="theme-panel flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-bold hover:opacity-85"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>Hide Bar Until Tapped</span>
          </button>
        </div>
      )}
    </div>
  );

  const renderContextStatus = (isCompactTopStrip: boolean) => {
    if (activeTurnPlayer) {
      return (
        <div className="flex items-center justify-center gap-2 text-xs font-medium truncate min-w-0">
          <span
            className={`font-semibold truncate ${
              isColoredDarkHeader && !isCompactTopStrip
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
          <span className="hidden sm:inline opacity-60" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline font-mono tabular-nums opacity-85">
            {roomState?.roomId}
          </span>
          <span className="hidden sm:inline opacity-60" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline tabular-nums opacity-85">
            Round {roomState?.roundNumber}
          </span>
        </div>
      );
    }

    if (roomState) {
      return (
        <div className="flex items-center gap-2 text-xs font-medium truncate min-w-0">
          <span className="font-semibold truncate max-w-[170px] sm:max-w-[220px]">
            {roomState.roomName}
          </span>
          <span aria-hidden="true" className="opacity-60">
            ·
          </span>
          <span className="font-mono font-semibold tabular-nums">
            {roomState.roomId}
          </span>
          <span aria-hidden="true" className="hidden sm:inline opacity-60">
            ·
          </span>
          <span className="hidden sm:inline opacity-85">
            {MODE_CONFIGS[roomState.mode].shortLabel}
          </span>
          <span aria-hidden="true" className="hidden md:inline opacity-60">
            ·
          </span>
          <span className="hidden md:inline tabular-nums opacity-85">
            Round {roomState.roundNumber}
          </span>
        </div>
      );
    }

    if (soloModeLabel) {
      return (
        <div className="flex items-center gap-2 text-xs font-medium opacity-85">
          <span>Offline Mode</span>
          <span aria-hidden="true">·</span>
          <span>{soloModeLabel}</span>
        </div>
      );
    }

    return null;
  };

  const renderReconnectPill = () => {
    if (!roomState || signalingStatus === 'connected') return null;
    if (isHost && onReconnectHost) {
      return (
        <button
          type="button"
          onClick={onReconnectHost}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-3 w-3 ${
              signalingStatus === 'reconnecting' ? 'animate-spin' : ''
            }`}
          />
          <span>
            {signalingStatus === 'reconnecting' ? 'Reconnecting…' : 'Reconnect'}
          </span>
        </button>
      );
    }
    return (
      <span className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 text-[11px] font-semibold text-amber-300 whitespace-nowrap shrink-0">
        <RefreshCw className="h-3 w-3 animate-spin" />
        <span>Reconnecting</span>
      </span>
    );
  };

  return (
    <>
      {isBottomDock ? (
        <>
          {/* Minimal context strip ONLY when inside a room/offline match (no LuckyTap title on top) */}
          {(roomState || soloModeLabel || signalingStatus !== 'connected') && (
            <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-center sm:justify-end gap-2.5 px-4 pt-3 pb-1 sm:px-6 theme-text-muted">
              {renderContextStatus(true)}
              {renderReconnectPill()}
            </header>
          )}

          {/* Apple Liquid Glass Bottom Tab Bar OR Compact Tucked Pill */}
          <div ref={menuScopeRef}>
            {dockTucked ? (
              <div
                className={`fixed right-3 z-40 lg:right-4 ${
                  inActiveGame
                    ? 'bottom-[calc(76px+env(safe-area-inset-bottom))] lg:bottom-[calc(14px+env(safe-area-inset-bottom))]'
                    : 'bottom-[calc(14px+env(safe-area-inset-bottom))]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSetDockTucked(false)}
                  aria-label="Open menu dock"
                  data-light-glass={isLightGlass ? 'true' : 'false'}
                  className="apple-glass-dock apple-dock-tab inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold shadow-2xl whitespace-nowrap opacity-90 hover:opacity-100"
                >
                  <PanelBottom className="h-3.5 w-3.5 theme-accent-text shrink-0" />
                  <span className="font-display font-extrabold">LuckyTap</span>
                  <ChevronUp className="h-3.5 w-3.5 opacity-75 shrink-0" />
                </button>
              </div>
            ) : (
              <nav
                aria-label="App Navigation Bar"
                data-light-glass={isLightGlass ? 'true' : 'false'}
                className="apple-glass-dock fixed left-1/2 z-40 -translate-x-1/2 max-w-[calc(100vw-16px)] rounded-[28px] px-1.5 sm:px-2 py-1.5"
                style={{ bottom: 'calc(12px + env(safe-area-inset-bottom))' }}
              >
                <div className="relative flex items-center gap-0.5 sm:gap-1.5">
                  {/* Brand integrated cleanly inside bottom menu bar */}
                  <div
                    className="flex min-h-[50px] items-center border-r pl-2 pr-2.5 sm:pl-2.5 sm:pr-3 shrink-0"
                    style={{ borderColor: 'var(--surface-border)' }}
                  >
                    <span className="font-display text-xs sm:text-sm font-extrabold tracking-tight theme-text whitespace-nowrap">
                      LuckyTap
                    </span>
                  </div>

                  {/* Tab 1: Themes */}
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu((m) => (m === 'THEME' ? null : 'THEME'))
                    }
                    aria-expanded={openMenu === 'THEME'}
                    aria-label="Choose your theme"
                    className={`apple-dock-tab inline-flex min-h-[50px] min-w-[42px] sm:min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-[20px] px-1.5 sm:px-2.5 py-1.5 text-[9.5px] sm:text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                      openMenu === 'THEME'
                        ? 'apple-dock-tab-active'
                        : 'hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      {currentThemeImageUrl ? (
                        <img
                          src={currentThemeImageUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-[17px] w-[17px] rounded-md object-cover border border-white/35 shrink-0"
                        />
                      ) : (
                        <Palette className="h-[17px] w-[17px] theme-accent-text shrink-0" />
                      )}
                      {!currentThemeImageUrl && (
                        <span
                          className="h-2 w-2 rounded-full border border-white/40"
                          style={{ backgroundColor: currentThemeSwatch[1] }}
                        />
                      )}
                    </div>
                    <span className="max-w-[48px] sm:max-w-[60px] truncate leading-tight">
                      {currentThemeShortLabel}
                    </span>
                  </button>

                  {/* Tab 2: Sound */}
                  <button
                    type="button"
                    onClick={onToggleSound}
                    aria-label={
                      soundEnabled ? 'Mute sound effects' : 'Enable sound effects'
                    }
                    className={`apple-dock-tab inline-flex min-h-[50px] min-w-[40px] sm:min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-[20px] px-1.5 sm:px-2.5 py-1.5 text-[9.5px] sm:text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                      !soundEnabled ? 'opacity-70' : ''
                    } hover:bg-white/10`}
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-[17px] w-[17px] theme-accent-text shrink-0" />
                    ) : (
                      <VolumeX className="h-[17px] w-[17px] shrink-0" />
                    )}
                    <span className="leading-tight">
                      {soundEnabled ? 'Sound' : 'Muted'}
                    </span>
                  </button>

                  {/* Tab 3: (i) Game Guide */}
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      setGuideOpen(true);
                    }}
                    aria-label="Game guide and rules"
                    className="apple-dock-tab inline-flex min-h-[50px] min-w-[40px] sm:min-w-[50px] flex-col items-center justify-center gap-0.5 rounded-[20px] px-1.5 sm:px-2.5 py-1.5 text-[9.5px] sm:text-[10px] font-semibold whitespace-nowrap shrink-0 hover:bg-white/10"
                  >
                    <Info className="h-[17px] w-[17px] theme-accent-text shrink-0" />
                    <span className="leading-tight">Guide</span>
                  </button>

                  {/* Tab 4: Add App (Mobile/PWA only) */}
                  <PWAInstallButton variant="dock" />

                  {/* Tab 5: Bar Preferences */}
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu((m) =>
                        m === 'BAR_PREFS' ? null : 'BAR_PREFS'
                      )
                    }
                    aria-expanded={openMenu === 'BAR_PREFS'}
                    aria-label="Customize menu bar position"
                    className={`apple-dock-tab inline-flex min-h-[50px] min-w-[38px] sm:min-w-[50px] flex-col items-center justify-center gap-0.5 rounded-[20px] px-1.5 sm:px-2.5 py-1.5 text-[9.5px] sm:text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                      openMenu === 'BAR_PREFS'
                        ? 'apple-dock-tab-active'
                        : 'hover:bg-white/10'
                    }`}
                  >
                    <SlidersHorizontal className="h-[17px] w-[17px] shrink-0" />
                    <span className="leading-tight">Bar</span>
                  </button>

                  {/* Tab 6: Host-only End Game in online room, or Exit in offline/solo */}
                  {((roomState && isHost) || (!roomState && soloModeLabel && onExitSolo)) && (
                    <button
                      type="button"
                      onClick={handleLeaveAction}
                      className="apple-dock-tab inline-flex min-h-[50px] min-w-[42px] sm:min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-[20px] px-1.5 sm:px-2.5 py-1.5 text-[9.5px] sm:text-[10px] font-bold text-rose-400 whitespace-nowrap shrink-0 hover:bg-rose-500/15"
                    >
                      <LogOut className="h-[17px] w-[17px] shrink-0" />
                      <span className="leading-tight">
                        {roomState ? 'End' : 'Exit'}
                      </span>
                    </button>
                  )}

                  {openMenu === 'THEME' && renderThemeMenuContent('up')}
                  {openMenu === 'BAR_PREFS' && renderBarPrefsMenu('up')}
                </div>
              </nav>
            )}
          </div>
        </>
      ) : (
        /* Classic Top Sticky Bar (User Selected) */
        <header
          ref={menuScopeRef}
          className="theme-header sticky top-0 z-40 border-b backdrop-blur-xl"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-6 px-4 py-3 sm:px-6">
            <span
              className={`font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 ${
                isColoredDarkHeader ? 'text-white' : 'theme-text'
              }`}
            >
              LuckyTap
            </span>

            <div
              className={`flex items-center justify-center gap-2.5 text-xs font-medium truncate min-w-0 ${
                isColoredDarkHeader ? 'text-white/85' : 'theme-text-muted'
              }`}
            >
              {renderContextStatus(false)}
              {renderReconnectPill()}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton isColoredDarkHeader={isColoredDarkHeader} />

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((m) => (m === 'THEME' ? null : 'THEME'))
                  }
                  aria-expanded={openMenu === 'THEME'}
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
                {openMenu === 'THEME' && renderThemeMenuContent('down')}
              </div>

              <button
                type="button"
                onClick={onToggleSound}
                aria-label={
                  soundEnabled ? 'Mute sound effects' : 'Enable sound effects'
                }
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

              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setGuideOpen(true);
                }}
                aria-label="Game guide and rules"
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isColoredDarkHeader
                    ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                    : 'theme-panel hover:opacity-90'
                }`}
              >
                <Info className="h-4 w-4 shrink-0" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((m) => (m === 'BAR_PREFS' ? null : 'BAR_PREFS'))
                  }
                  aria-expanded={openMenu === 'BAR_PREFS'}
                  aria-label="Menu bar placement"
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isColoredDarkHeader
                      ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                      : 'theme-panel hover:opacity-90'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4 shrink-0" />
                </button>
                {openMenu === 'BAR_PREFS' && renderBarPrefsMenu('down')}
              </div>

              {roomState && isHost && (
                <button
                  type="button"
                  onClick={handleLeaveAction}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-500 transition-colors hover:bg-rose-500/25 whitespace-nowrap shrink-0"
                  style={
                    isColoredDarkHeader
                      ? { color: '#FECDD3', borderColor: 'rgba(255,255,255,0.3)' }
                      : undefined
                  }
                >
                  <LogOut className="h-4 w-4" />
                  <span>End Game</span>
                </button>
              )}

              {!roomState && soloModeLabel && onExitSolo && (
                <button
                  type="button"
                  onClick={handleLeaveAction}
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
      )}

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
                ? 'End Game for Everyone?'
                : 'Exit Offline Game?'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed theme-text-soft">
              {pendingLeaveConfirm === 'ONLINE'
                ? 'Only the Host can end the game. Ending now will close this room and return all joined players to the home screen.'
                : 'Going back to the home screen will end your current offline session.'}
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
                {pendingLeaveConfirm === 'ONLINE' ? 'Yes, End Game' : 'Yes, Exit'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* (i) Game Guide & Rules Modal */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="LuckyTap Game Guide"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'var(--modal-backdrop)' }}
        >
          <div
            className="glass-surface relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6"
            style={{ backgroundColor: 'var(--surface-solid)' }}
          >
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              aria-label="Close guide"
              className="theme-panel sticky float-right inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:opacity-80"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="theme-accent-box flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
                <Info className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold theme-text">
                  LuckyTap Game Guide
                </h2>
                <p className="text-xs theme-text-muted">
                  Rules &amp; modes for every game in the app
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3.5">
              <div className="theme-panel rounded-2xl p-4 flex items-start gap-3">
                <div className="theme-accent-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Grid3X3 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold theme-text">
                    Bingo 25 · Online or Paper Ticket (2–4 Players)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed theme-text-muted">
                    5×5 ticket with numbers 1–25. Players take turns picking any
                    uncalled number. Claim a straight line, Four Corners, 5
                    lines (B-I-N-G-O), or Full House.
                  </p>
                </div>
              </div>

              <div className="theme-panel rounded-2xl p-4 flex items-start gap-3">
                <div className="theme-secondary-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Hash className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold theme-text">
                    Housie / Tambola 99 · Online or Paper Ticket (2–100 Players)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed theme-text-muted">
                    Classic 3×9 grid with 15 numbers. Host draws numbers 1–99
                    manually or with an auto-draw timer, with up to 5 prizes per
                    line, Early Five (Jaldi 5), and Full House.
                  </p>
                </div>
              </div>

              <div className="theme-panel rounded-2xl p-4 flex items-start gap-3">
                <div className="theme-accent-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Dices className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold theme-text">
                    Snakes &amp; Ladders · Easy (100) / Medium (200) / Hard (500)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed theme-text-muted">
                    Choose Easy (100), Medium (200), or Hard (500) boards. Roll
                    dice, earn an extra turn whenever you climb a ladder or roll
                    a 6, dodge snakes, and land an exact roll on the top tile.
                  </p>
                </div>
              </div>

              <div className="theme-panel rounded-2xl p-4 flex items-start gap-3">
                <div className="theme-secondary-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Dices className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold theme-text">
                    Ludo · Online or Single-Device Offline (2–4 Players)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed theme-text-muted">
                    Theme-styled 15×15 cross board. Roll a 6 to launch a token,
                    capture rivals on unsafe squares, rest safely on Star &amp;
                    Start tiles, and guide all 4 tokens Home first.
                  </p>
                </div>
              </div>

              <div className="theme-panel rounded-2xl p-4 flex items-start gap-3">
                <div className="theme-accent-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold theme-text">
                    Candy Land · Online or Single-Device Offline (2–4 Players)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed theme-text-muted">
                    64-tile sweet path! Draw single color, double color, or
                    Sweet Landmark cards, ride Rainbow shortcuts, watch out for
                    Sticky Licorice turn-skips, and reach Candy Castle first.
                  </p>
                </div>
              </div>

              <div className="theme-panel rounded-2xl p-4 flex items-start gap-3">
                <div className="theme-secondary-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold theme-text">
                    Offline Play &amp; Custom Coin Icon Packs
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed theme-text-muted">
                    Open <strong>Offline Play</strong> anytime without internet
                    for 2–4 player Pass &amp; Play boards, paper Bingo/Housie
                    tickets, or the Offline Housie 1–99 Number Picker (random
                    draw, auto-timer, manual grid tap &amp; voice callout).
                    Every player can pick their own Coin Icon Pack (Royalty,
                    Cosmos, Sweets, Arcade, Critters, or Classic)!
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="theme-cta mt-5 w-full min-h-[46px] rounded-2xl text-xs font-bold hover:brightness-105"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
