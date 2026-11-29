import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePeerRoom } from './hooks/usePeerRoom';
import { soundEngine } from './utils/sound';
import { Header } from './components/Header';
import { EntryScreen } from './components/EntryScreen';
import { LobbyBento } from './components/LobbyBento';
import { GameArena } from './components/GameArena';
import { WinnerModal } from './components/WinnerModal';

export default function App() {
  const [soundEnabled, setSoundEnabled] = useState(true);

  const initialRoomCode = useMemo(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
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

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0B0F19] text-slate-100">
      {/* Subtle Ambient Obsidian Radial Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-emerald-500/[0.07] blur-[120px]" />
        <div className="absolute -right-32 top-1/3 h-[380px] w-[380px] rounded-full bg-amber-500/[0.06] blur-[120px]" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          roomState={roomState}
          myPlayerId={myPlayerId}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onLeaveRoom={leaveRoom}
        />

        {connectionPhase !== 'IN_ROOM' || !roomState || !myPlayerId || !myTicket ? (
          <EntryScreen
            initialRoomCode={initialRoomCode}
            connectionPhase={connectionPhase}
            pendingAuthInfo={pendingAuthInfo}
            errorMessage={errorMessage}
            onClearError={() => setErrorMessage(null)}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
          />
        ) : roomState.phase === 'LOBBY' ? (
          <LobbyBento
            roomState={roomState}
            myPlayerId={myPlayerId}
            isHost={isHost}
            myTicket={myTicket}
            hostAccessKey={hostAccessKey}
            onShuffleTicket={shuffleTicket}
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
        )}
      </div>

      {/* Winner Celebration Modal */}
      {roomState && (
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
              className={`rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-xl ${
                toast.variant === 'error'
                  ? 'border-rose-500/40 bg-rose-950/90 text-rose-100'
                  : toast.variant === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100'
                  : 'border-white/[0.12] bg-slate-900/90 text-slate-100'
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
