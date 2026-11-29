import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Palette, X } from 'lucide-react';
import { usePeerRoom } from './hooks/usePeerRoom';
import { soundEngine } from './utils/sound';
import { GameMode, GameTicket, MODE_CONFIGS } from './types/game';
import {
  AppThemeId,
  CustomThemeConfig,
  decodeThemeShareCode,
  DEFAULT_CUSTOM_THEME,
  getCustomThemeCssVars,
  getSavedCustomTheme,
  getSavedTheme,
  saveCustomTheme,
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
} from './types/theme';
import { Header } from './components/Header';
import { EntryScreen } from './components/EntryScreen';
import { LobbyBento } from './components/LobbyBento';
import { GameArena } from './components/GameArena';
import { SoloTicketArena } from './components/SoloTicketArena';
import { WinnerModal } from './components/WinnerModal';
import { CustomThemeModal } from './components/CustomThemeModal';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [theme, setTheme] = useState<AppThemeId>(() => getSavedTheme());
  const [customTheme, setCustomTheme] = useState<CustomThemeConfig | null>(() =>
    getSavedCustomTheme()
  );
  const [customThemeModalOpen, setCustomThemeModalOpen] = useState(false);
  const [pendingIncomingTheme, setPendingIncomingTheme] =
    useState<CustomThemeConfig | null>(() => {
      try {
        const params = new URLSearchParams(window.location.search);
        const rawTheme = params.get('theme');
        return rawTheme ? decodeThemeShareCode(rawTheme) : null;
      } catch {
        return null;
      }
    });
  const [soloGame, setSoloGame] = useState<{
    mode: GameMode;
    ticket: GameTicket;
  } | null>(null);

  const activeThemeOption =
    THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];
  const resolvedCustomTheme = customTheme ?? DEFAULT_CUSTOM_THEME;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    soundEngine.setTheme(theme, resolvedCustomTheme.isLight);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {}
  }, [theme, resolvedCustomTheme.isLight]);
  const customCssVars = useMemo(
    () =>
      theme === 'custom'
        ? getCustomThemeCssVars(resolvedCustomTheme)
        : undefined,
    [theme, resolvedCustomTheme]
  );
  const activeBgImageUrl =
    theme === 'custom'
      ? resolvedCustomTheme.imageDataUrl
      : activeThemeOption.imageUrl;
  const activeBgOverlay =
    theme === 'custom'
      ? resolvedCustomTheme.isLight
        ? 'rgba(248, 250, 252, 0.36)'
        : 'rgba(11, 15, 25, 0.45)'
      : activeThemeOption.backdropOverlay;

  const initialRoomCode = useMemo(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('room') || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6);
    } catch {
      return '';
    }
  }, []);

  const {
    connectionPhase,
    roomState,
    myPlayerId,
    isHost,
    myTicket,
    daubedNumbers,
    autoDaub,
    setAutoDaub,
    hostAccessKey,
    pendingAuthInfo,
    errorMessage,
    setErrorMessage,
    toasts,
    latestWinnerBanner,
    sharedRoomThemes,
    dismissWinnerBanner,
    createRoom,
    joinRoom,
    leaveRoom,
    shuffleTicket,
    updateHousiePrizeLimits,
    startGame,
    pickBingoNumber,
    drawHousieNumber,
    setAutoDrawInterval,
    toggleDaubNumber,
    claimWin,
    playAgain,
    finishRoundEarly,
    shareThemeToRoom,
  } = usePeerRoom();

  const clearThemeParamFromUrl = () => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('theme')) {
        url.searchParams.delete('theme');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {}
  };

  const applySharedCustomTheme = (cfg: CustomThemeConfig) => {
    saveCustomTheme(cfg);
    setCustomTheme(cfg);
    setTheme('custom');
    soundEngine.setTheme('custom', cfg.isLight);
    soundEngine.playThemeSwitch();
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    soundEngine.enabled = next;
    setSoundEnabled(next);
  };

  const inOnlineRoom =
    connectionPhase === 'IN_ROOM' &&
    Boolean(roomState) &&
    Boolean(myPlayerId) &&
    Boolean(myTicket);

  const isActiveGameSession =
    (inOnlineRoom && roomState?.phase === 'PLAYING') || Boolean(soloGame);

  useEffect(() => {
    if (!isActiveGameSession) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isActiveGameSession]);

  return (
    <div
      className="app-shell relative min-h-screen overflow-x-hidden"
      style={customCssVars}
    >
      {/* Personal Player-Level Theme Background Image + Subtle Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {activeBgImageUrl && (
          <>
            <img
              src={activeBgImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{ backgroundColor: activeBgOverlay }}
            />
          </>
        )}
        <div
          className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full blur-[120px]"
          style={{ background: 'var(--glow-1)' }}
        />
        <div
          className="absolute -right-32 top-1/3 h-[380px] w-[380px] rounded-full blur-[120px]"
          style={{ background: 'var(--glow-2)' }}
        />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          roomState={inOnlineRoom ? roomState : null}
          myPlayerId={inOnlineRoom ? myPlayerId : null}
          soloModeLabel={
            !inOnlineRoom && soloGame
              ? MODE_CONFIGS[soloGame.mode].shortLabel
              : null
          }
          soundEnabled={soundEnabled}
          theme={theme}
          customTheme={customTheme}
          sharedRoomThemes={sharedRoomThemes}
          onChangeTheme={setTheme}
          onOpenCustomTheme={() => setCustomThemeModalOpen(true)}
          onShareThemeToRoom={shareThemeToRoom}
          onApplySharedTheme={applySharedCustomTheme}
          onToggleSound={handleToggleSound}
          onLeaveRoom={leaveRoom}
          onExitSolo={() => setSoloGame(null)}
        />

        {inOnlineRoom && roomState && myPlayerId && myTicket ? (
          roomState.phase === 'LOBBY' ? (
            <LobbyBento
              roomState={roomState}
              myPlayerId={myPlayerId}
              isHost={isHost}
              myTicket={myTicket}
              hostAccessKey={hostAccessKey}
              onShuffleTicket={shuffleTicket}
              onUpdateHousiePrizeLimits={updateHousiePrizeLimits}
              onStartGame={startGame}
            />
          ) : (
            <GameArena
              roomState={roomState}
              myPlayerId={myPlayerId}
              isHost={isHost}
              myTicket={myTicket}
              daubedNumbers={daubedNumbers}
              autoDaub={autoDaub}
              onToggleAutoDaub={() => setAutoDaub((v) => !v)}
              onToggleDaub={toggleDaubNumber}
              onPickBingoNumber={pickBingoNumber}
              onDrawHousieNumber={drawHousieNumber}
              onSetAutoDraw={setAutoDrawInterval}
              onClaimWin={claimWin}
              onPlayAgain={playAgain}
              onFinishRound={finishRoundEarly}
            />
          )
        ) : soloGame ? (
          <SoloTicketArena
            initialMode={soloGame.mode}
            initialTicket={soloGame.ticket}
            onExit={() => setSoloGame(null)}
          />
        ) : (
          <EntryScreen
            initialRoomCode={initialRoomCode}
            connectionPhase={connectionPhase}
            pendingAuthInfo={pendingAuthInfo}
            errorMessage={errorMessage}
            onClearError={() => setErrorMessage(null)}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            onStartSolo={(mode, ticket) => setSoloGame({ mode, ticket })}
          />
        )}
      </div>

      {/* Custom Personal Theme Builder & Share Modal */}
      <CustomThemeModal
        open={customThemeModalOpen}
        initialConfig={customTheme}
        canShareToRoom={inOnlineRoom}
        onShareToRoom={(cfg) => {
          saveCustomTheme(cfg);
          setCustomTheme(cfg);
          setTheme('custom');
          soundEngine.setTheme('custom', cfg.isLight);
          shareThemeToRoom(cfg);
        }}
        onClose={() => setCustomThemeModalOpen(false)}
        onSave={(cfg) => {
          const ok = saveCustomTheme(cfg);
          if (!ok) return false;
          setCustomTheme(cfg);
          setTheme('custom');
          soundEngine.setTheme('custom', cfg.isLight);
          soundEngine.playThemeSwitch();
          setCustomThemeModalOpen(false);
          return true;
        }}
      />

      {/* Incoming Shared Theme Invite Modal (from ?theme= link) */}
      {pendingIncomingTheme && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shared Theme Invite"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'var(--modal-backdrop)' }}
        >
          <div
            className="glass-surface relative w-full max-w-sm rounded-3xl p-6"
            style={{ backgroundColor: 'var(--surface-solid)' }}
          >
            <button
              type="button"
              onClick={() => {
                setPendingIncomingTheme(null);
                clearThemeParamFromUrl();
              }}
              aria-label="Close"
              className="theme-panel absolute right-4 top-4 inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:opacity-80"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="theme-accent-box flex h-11 w-11 items-center justify-center rounded-2xl">
              <Palette className="h-5 w-5" />
            </div>

            <h2 className="mt-4 font-display text-lg font-extrabold theme-text">
              Shared Theme Received!
            </h2>
            <p className="mt-1 text-xs theme-text-muted">
              A friend shared their custom theme{' '}
              <strong className="theme-text">{pendingIncomingTheme.name}</strong>{' '}
              with you.
            </p>

            <div
              className="mt-4 rounded-2xl border p-3.5"
              style={{
                backgroundColor: pendingIncomingTheme.backgroundColor,
                borderColor: pendingIncomingTheme.accentColor,
              }}
            >
              <div
                className="rounded-xl border p-3"
                style={{
                  backgroundColor: pendingIncomingTheme.isLight
                    ? 'rgba(255, 255, 255, 0.86)'
                    : 'rgba(15, 23, 42, 0.78)',
                  borderColor: pendingIncomingTheme.accentColor,
                  color: pendingIncomingTheme.isLight ? '#0F172A' : '#FFFFFF',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold truncate">
                    {pendingIncomingTheme.name}
                  </span>
                  <span className="text-[10px] opacity-80">
                    {pendingIncomingTheme.isLight ? 'Light Glass' : 'Dark Glass'}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className="h-5 w-5 rounded-full border border-white/40"
                    style={{ backgroundColor: pendingIncomingTheme.backgroundColor }}
                  />
                  <span
                    className="h-5 w-5 rounded-full border border-white/40"
                    style={{ backgroundColor: pendingIncomingTheme.accentColor }}
                  />
                  <span
                    className="h-5 w-5 rounded-full border border-white/40"
                    style={{ backgroundColor: pendingIncomingTheme.secondaryColor }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPendingIncomingTheme(null);
                  clearThemeParamFromUrl();
                }}
                className="theme-panel flex-1 min-h-[46px] rounded-2xl px-4 text-xs font-bold hover:opacity-85"
              >
                Keep Mine
              </button>
              <button
                type="button"
                onClick={() => {
                  applySharedCustomTheme(pendingIncomingTheme);
                  setPendingIncomingTheme(null);
                  clearThemeParamFromUrl();
                }}
                className="theme-cta flex-1 min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 text-xs font-bold hover:brightness-105"
              >
                <Check className="h-4 w-4" />
                <span>Apply Theme</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />

      {/* Winner Celebration Modal */}
      {inOnlineRoom && roomState && (
        <WinnerModal
          winner={latestWinnerBanner}
          roomState={roomState}
          isHost={isHost}
          onDismiss={dismissWinnerBanner}
          onPlayAgain={playAgain}
        />
      )}

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-20 z-50 flex w-full max-w-xs flex-col gap-2"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              className={`rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl backdrop-blur-xl ${
                toast.variant === 'error'
                  ? 'border-rose-500/50 bg-rose-950/92 text-rose-100'
                  : toast.variant === 'success'
                  ? 'border-emerald-500/50 bg-emerald-950/92 text-emerald-100'
                  : 'glass-surface theme-text'
              }`}
            >
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
