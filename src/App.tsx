import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePeerRoom } from './hooks/usePeerRoom';
import { soundEngine } from './utils/sound';
import { GameMode, GameTicket, MODE_CONFIGS } from './types/game';
import {
  AppThemeId,
  CustomThemeConfig,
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
  } = usePeerRoom();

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
          onChangeTheme={setTheme}
          onOpenCustomTheme={() => setCustomThemeModalOpen(true)}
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

      {/* Custom Personal Theme Builder Modal */}
      <CustomThemeModal
        open={customThemeModalOpen}
        initialConfig={customTheme}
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
