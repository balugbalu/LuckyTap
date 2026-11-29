import { useState, FormEvent } from 'react';
import {
  ArrowRight,
  Globe,
  Grid3X3,
  Hash,
  KeyRound,
  Lock,
  ShieldCheck,
  Users,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  ConnectionPhase,
  GameMode,
  MODE_CONFIGS,
  RoomPrivacy,
} from '../types/game';

interface EntryScreenProps {
  initialRoomCode: string;
  connectionPhase: ConnectionPhase;
  pendingAuthInfo: { roomId: string; roomName: string; mode: GameMode } | null;
  errorMessage: string | null;
  onClearError: () => void;
  onCreateRoom: (params: {
    displayName: string;
    roomName: string;
    mode: GameMode;
    privacy: RoomPrivacy;
  }) => void;
  onJoinRoom: (params: {
    displayName: string;
    roomId: string;
    accessKey?: string;
  }) => void;
}

export function EntryScreen({
  initialRoomCode,
  connectionPhase,
  pendingAuthInfo,
  errorMessage,
  onClearError,
  onCreateRoom,
  onJoinRoom,
}: EntryScreenProps) {
  const [activeTab, setActiveTab] = useState<'CREATE' | 'JOIN'>(
    initialRoomCode ? 'JOIN' : 'CREATE'
  );
  const [displayName, setDisplayName] = useState<string>(() => {
    try {
      return localStorage.getItem('velvetcall_display_name') || '';
    } catch {
      return '';
    }
  });
  const [roomName, setRoomName] = useState<string>('');
  const [mode, setMode] = useState<GameMode>('BINGO_25');
  const [privacy, setPrivacy] = useState<RoomPrivacy>('PUBLIC');
  const [joinRoomId, setJoinRoomId] = useState<string>(initialRoomCode);
  const [accessKey, setAccessKey] = useState<string>('');
  const [localValidationError, setLocalValidationError] = useState<string | null>(
    null
  );

  const isBusy =
    connectionPhase === 'CREATING_ROOM' || connectionPhase === 'CONNECTING';
  const shownError = localValidationError || errorMessage;

  const saveDisplayName = (name: string) => {
    try {
      localStorage.setItem('velvetcall_display_name', name);
    } catch {}
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    onClearError();

    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setLocalValidationError('Please enter your Display Name first.');
      return;
    }
    saveDisplayName(trimmedName);

    if (activeTab === 'CREATE') {
      onCreateRoom({
        displayName: trimmedName,
        roomName: roomName.trim() || `${trimmedName}'s Table`,
        mode,
        privacy,
      });
    } else {
      const cleanedId = joinRoomId.trim().toUpperCase();
      if (cleanedId.length !== 6) {
        setLocalValidationError('Room ID must be 6 characters.');
        return;
      }
      if (
        connectionPhase === 'NEEDS_ACCESS_KEY' &&
        accessKey.trim().length !== 4
      ) {
        setLocalValidationError('Please enter the 4-digit Access Key.');
        return;
      }
      onJoinRoom({
        displayName: trimmedName,
        roomId: cleanedId,
        accessKey: accessKey.trim() || undefined,
      });
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Editorial Hero & Rules Summary */}
        <section className="lg:col-span-5 lg:pt-4">
          <p className="text-xs font-semibold tracking-wider text-emerald-400">
            Serverless WebRTC Multiplayer
          </p>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl [text-wrap:balance]">
            Tactile Bingo &amp; Housie, straight in the browser.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Host a room directly from your device and invite friends with a
            single link. No sign-ups, no servers, and cryptographic number draws
            verified in real time.
          </p>

          <div className="mt-8 space-y-4 border-t border-white/[0.08] pt-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                <Grid3X3 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-white">
                  Bingo 25 · Rotating Callers (2–4 Players)
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Every player takes a turn picking an uncalled number from
                  1–25 on a 5×5 ticket.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
                <Hash className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-white">
                  Housie / Tambola 99 · Blind Host Draw (2–100 Players)
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Classic 3×9 tickets with 15 numbers. Host triggers blind
                  cryptographic draws with optional auto-draw.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-white">
                  Verified Claims &amp; Auto-Daub
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Tap numbers to stamp them or enable Auto-Daub. Winning
                  patterns light up for instant host verification.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Liquid Glass Entry Card */}
        <section className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="glass-surface rounded-3xl p-5 sm:p-8"
          >
            {/* Display Name */}
            <div>
              <label
                htmlFor="display-name"
                className="block text-sm font-semibold text-slate-200"
              >
                Your Display Name
              </label>
              <input
                id="display-name"
                type="text"
                maxLength={24}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setLocalValidationError(null);
                }}
                placeholder="e.g. Alex, Maya, Sam"
                disabled={isBusy}
                className="mt-2 w-full min-h-[48px] rounded-2xl border border-white/[0.1] bg-slate-950/60 px-4 text-base text-white placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60"
              />
            </div>

            {/* Segmented Tabs: Create vs Join */}
            <div
              role="tablist"
              aria-label="Room action"
              className="mt-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-white/[0.08] bg-slate-950/50 p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'CREATE'}
                onClick={() => {
                  setActiveTab('CREATE');
                  setLocalValidationError(null);
                  onClearError();
                }}
                className={`min-h-[44px] rounded-xl px-4 text-sm font-semibold transition-all whitespace-nowrap ${
                  activeTab === 'CREATE'
                    ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Create a Room
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'JOIN'}
                onClick={() => {
                  setActiveTab('JOIN');
                  setLocalValidationError(null);
                  onClearError();
                }}
                className={`min-h-[44px] rounded-xl px-4 text-sm font-semibold transition-all whitespace-nowrap ${
                  activeTab === 'JOIN'
                    ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Join a Room
              </button>
            </div>

            {activeTab === 'CREATE' ? (
              <div className="mt-6 space-y-6">
                {/* Room Name */}
                <div>
                  <label
                    htmlFor="room-name"
                    className="block text-sm font-semibold text-slate-200"
                  >
                    Room Name
                  </label>
                  <input
                    id="room-name"
                    type="text"
                    maxLength={36}
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g. Friday Night Tambola"
                    disabled={isBusy}
                    className="mt-2 w-full min-h-[48px] rounded-2xl border border-white/[0.1] bg-slate-950/60 px-4 text-base text-white placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60"
                  />
                </div>

                {/* Game Mode Selector */}
                <div>
                  <span className="block text-sm font-semibold text-slate-200">
                    Select Game Mode
                  </span>
                  <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(['BINGO_25', 'HOUSIE_99'] as GameMode[]).map((mKey) => {
                      const cfg = MODE_CONFIGS[mKey];
                      const selected = mode === mKey;
                      return (
                        <button
                          key={mKey}
                          type="button"
                          onClick={() => setMode(mKey)}
                          disabled={isBusy}
                          className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all min-h-[44px] ${
                            selected
                              ? 'border-emerald-400/70 bg-emerald-500/12 shadow-[inset_0_1px_0_0_rgba(16,185,129,0.25)]'
                              : 'border-white/[0.08] bg-slate-950/40 hover:border-white/[0.18] hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="font-display text-base font-bold text-white">
                              {cfg.shortLabel}
                            </span>
                            <span className="text-xs font-mono font-semibold text-emerald-300 tabular-nums">
                              {cfg.minPlayers}–{cfg.maxPlayers} players
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                            {cfg.ticketDescription}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-300">
                            {cfg.turnRuleDescription}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Room Privacy Selector */}
                <div>
                  <span className="block text-sm font-semibold text-slate-200">
                    Room Privacy
                  </span>
                  <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPrivacy('PUBLIC')}
                      disabled={isBusy}
                      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all min-h-[44px] ${
                        privacy === 'PUBLIC'
                          ? 'border-emerald-400/70 bg-emerald-500/12'
                          : 'border-white/[0.08] bg-slate-950/40 hover:border-white/[0.18]'
                      }`}
                    >
                      <Globe
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          privacy === 'PUBLIC' ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      />
                      <div>
                        <div className="text-sm font-semibold text-white">
                          Public Room
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          One-click shareable invite link, no password.
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPrivacy('PRIVATE')}
                      disabled={isBusy}
                      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all min-h-[44px] ${
                        privacy === 'PRIVATE'
                          ? 'border-amber-400/70 bg-amber-500/12'
                          : 'border-white/[0.08] bg-slate-950/40 hover:border-white/[0.18]'
                      }`}
                    >
                      <Lock
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          privacy === 'PRIVATE' ? 'text-amber-400' : 'text-slate-400'
                        }`}
                      />
                      <div>
                        <div className="text-sm font-semibold text-white">
                          Private Room
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          6-character Room ID plus 4-digit Access Key.
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {/* Room ID Input */}
                <div>
                  <label
                    htmlFor="join-room-id"
                    className="block text-sm font-semibold text-slate-200"
                  >
                    6-Character Room ID
                  </label>
                  <input
                    id="join-room-id"
                    type="text"
                    maxLength={6}
                    value={joinRoomId}
                    onChange={(e) => {
                      setJoinRoomId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                      setLocalValidationError(null);
                      onClearError();
                    }}
                    placeholder="e.g. K7M9P2"
                    disabled={isBusy}
                    className="mt-2 w-full min-h-[52px] rounded-2xl border border-white/[0.1] bg-slate-950/60 px-4 font-mono text-xl font-bold tracking-[0.25em] text-white uppercase placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60"
                  />
                </div>

                {/* Private Access Key prompt or optional field */}
                {connectionPhase === 'NEEDS_ACCESS_KEY' && pendingAuthInfo ? (
                  <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                      <KeyRound className="h-4 w-4 text-amber-400" />
                      <span>
                        {pendingAuthInfo.roomName} requires a 4-digit Access Key
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-amber-100/70">
                      Mode: {MODE_CONFIGS[pendingAuthInfo.mode].shortLabel} · Ask
                      the Host for the secret 4-digit key.
                    </p>
                    <input
                      id="access-key-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      autoFocus
                      value={accessKey}
                      onChange={(e) => {
                        setAccessKey(e.target.value.replace(/\D/g, ''));
                        setLocalValidationError(null);
                        onClearError();
                      }}
                      placeholder="4-digit key"
                      className="mt-3 w-full min-h-[48px] rounded-xl border border-amber-400/40 bg-slate-950/80 px-4 font-mono text-lg font-bold tracking-[0.35em] text-amber-200 placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-amber-300 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="optional-access-key"
                      className="flex items-center justify-between text-sm font-semibold text-slate-200"
                    >
                      <span>Access Key</span>
                      <span className="text-xs font-normal text-slate-400">
                        Required only for Private Rooms
                      </span>
                    </label>
                    <input
                      id="optional-access-key"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={accessKey}
                      onChange={(e) =>
                        setAccessKey(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="Optional 4-digit key"
                      disabled={isBusy}
                      className="mt-2 w-full min-h-[48px] rounded-2xl border border-white/[0.1] bg-slate-950/60 px-4 font-mono text-base font-semibold tracking-[0.25em] text-white placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Error Alert */}
            {shownError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{shownError}</span>
              </div>
            )}

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={isBusy}
              className="mt-6 flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-emerald-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:brightness-105 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>
                    {connectionPhase === 'CREATING_ROOM'
                      ? 'Creating P2P Room…'
                      : 'Connecting to Host…'}
                  </span>
                </>
              ) : activeTab === 'CREATE' ? (
                <>
                  <Users className="h-5 w-5" />
                  <span>Create Room</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              ) : (
                <>
                  <span>
                    {connectionPhase === 'NEEDS_ACCESS_KEY'
                      ? 'Verify Key & Enter Room'
                      : 'Join Room'}
                  </span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
