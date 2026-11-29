import { useState, FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Globe,
  Grid3X3,
  Hash,
  KeyRound,
  Loader2,
  Lock,
  Minus,
  Palette,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import {
  BingoTicket as BingoTicketType,
  ConnectionPhase,
  DEFAULT_HOUSIE_PRIZE_LIMITS,
  GameMode,
  GameTicket,
  HousiePatternId,
  HousiePrizeLimits,
  HousieTicket as HousieTicketType,
  MODE_CONFIGS,
  RoomPrivacy,
} from '../types/game';
import { AppThemeId, CustomThemeConfig, THEME_OPTIONS } from '../types/theme';
import { generateTicketForMode } from '../utils/tickets';
import { QrScannerModal } from './QrScannerModal';
import { BingoTicket } from './BingoTicket';
import { HousieTicket } from './HousieTicket';

interface EntryScreenProps {
  initialRoomCode: string;
  connectionPhase: ConnectionPhase;
  pendingAuthInfo: { roomId: string; roomName: string; mode: GameMode } | null;
  errorMessage: string | null;
  theme: AppThemeId;
  customTheme: CustomThemeConfig | null;
  onChangeTheme: (theme: AppThemeId) => void;
  onOpenCustomTheme: () => void;
  onClearError: () => void;
  onCreateRoom: (params: {
    displayName: string;
    roomName: string;
    mode: GameMode;
    privacy: RoomPrivacy;
    housiePrizeLimits?: HousiePrizeLimits;
  }) => void;
  onJoinRoom: (params: {
    displayName: string;
    roomId: string;
    accessKey?: string;
  }) => void;
  onStartSolo: (mode: GameMode, ticket: GameTicket) => void;
}

const HOUSIE_CREATION_ROWS: {
  key: HousiePatternId;
  label: string;
  hint: string;
  min: number;
}[] = [
  { key: 'FULL_HOUSE', label: 'Full House', hint: '1 to 5 houses', min: 1 },
  {
    key: 'EARLY_FIVE',
    label: 'Jaldi 5 (Early Five)',
    hint: '0 to 5 wins',
    min: 0,
  },
  { key: 'TOP_LINE', label: 'Top Line', hint: '0 to 5 wins', min: 0 },
  { key: 'MIDDLE_LINE', label: 'Middle Line', hint: '0 to 5 wins', min: 0 },
  { key: 'BOTTOM_LINE', label: 'Bottom Line', hint: '0 to 5 wins', min: 0 },
];

export function EntryScreen({
  initialRoomCode,
  connectionPhase,
  pendingAuthInfo,
  errorMessage,
  theme,
  customTheme,
  onChangeTheme,
  onOpenCustomTheme,
  onClearError,
  onCreateRoom,
  onJoinRoom,
  onStartSolo,
}: EntryScreenProps) {
  const [activeTab, setActiveTab] = useState<'CREATE' | 'JOIN' | 'SOLO'>(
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
  const [housiePrizeLimits, setHousiePrizeLimits] = useState<HousiePrizeLimits>({
    ...DEFAULT_HOUSIE_PRIZE_LIMITS,
  });
  const [joinRoomId, setJoinRoomId] = useState<string>(initialRoomCode);
  const [accessKey, setAccessKey] = useState<string>('');
  const [scannerOpen, setScannerOpen] = useState<boolean>(false);
  const [localValidationError, setLocalValidationError] = useState<string | null>(
    null
  );

  // Solo / Paper-Game Ticket generator state
  const [soloMode, setSoloMode] = useState<GameMode>('HOUSIE_99');
  const [soloTicket, setSoloTicket] = useState<GameTicket>(() =>
    generateTicketForMode('HOUSIE_99')
  );

  const isBusy =
    connectionPhase === 'CREATING_ROOM' || connectionPhase === 'CONNECTING';
  const shownError = localValidationError || errorMessage;

  const totalHousiePrizes =
    housiePrizeLimits.FULL_HOUSE +
    housiePrizeLimits.EARLY_FIVE +
    housiePrizeLimits.TOP_LINE +
    housiePrizeLimits.MIDDLE_LINE +
    housiePrizeLimits.BOTTOM_LINE;

  const saveDisplayName = (name: string) => {
    try {
      localStorage.setItem('velvetcall_display_name', name);
    } catch {}
  };

  const applyPrizePreset = (val: number) => {
    setHousiePrizeLimits({
      FULL_HOUSE: val,
      EARLY_FIVE: val,
      TOP_LINE: val,
      MIDDLE_LINE: val,
      BOTTOM_LINE: val,
    });
  };

  const stepPrize = (key: HousiePatternId, delta: number, min: number) => {
    setHousiePrizeLimits((prev) => ({
      ...prev,
      [key]: Math.max(min, Math.min(5, prev[key] + delta)),
    }));
  };

  const handleSoloModeChange = (nextMode: GameMode) => {
    setSoloMode(nextMode);
    setSoloTicket(generateTicketForMode(nextMode));
  };

  const handleShuffleSoloTicket = () => {
    setSoloTicket(generateTicketForMode(soloMode));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    onClearError();

    if (activeTab === 'SOLO') {
      onStartSolo(soloMode, soloTicket);
      return;
    }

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
        housiePrizeLimits: mode === 'HOUSIE_99' ? housiePrizeLimits : undefined,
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
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10 space-y-6">
      {/* Visible Home Screen Theme Bar (Personal Player-Level) */}
      <section className="glass-surface rounded-2xl p-3.5 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 text-xs font-bold theme-text">
            <Palette className="h-4 w-4 theme-accent-text shrink-0" />
            <span>Your Theme</span>
            <span className="font-normal theme-text-muted">
              (Only for your screen)
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenCustomTheme}
            className="theme-accent-box inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-opacity hover:opacity-90"
          >
            {customTheme ? (
              <>
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit My Theme</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Create Own Theme</span>
              </>
            )}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {THEME_OPTIONS.map((opt) => {
            const active = opt.id === theme;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTheme(opt.id)}
                className={`flex min-h-[46px] items-center gap-2 rounded-xl border p-1.5 text-left text-xs font-bold transition-all ${
                  active
                    ? 'theme-accent-box ring-2 ring-emerald-400/40'
                    : 'theme-panel hover:opacity-90'
                }`}
              >
                {opt.imageUrl ? (
                  <img
                    src={opt.imageUrl}
                    alt={opt.label}
                    referrerPolicy="no-referrer"
                    className="h-8 w-10 rounded-lg object-cover border border-black/20 shrink-0"
                  />
                ) : (
                  <span
                    className="flex h-8 w-10 items-center justify-center -space-x-1 rounded-lg border border-white/15 shrink-0"
                    style={{ backgroundColor: opt.swatch[0] }}
                  >
                    {opt.swatch.slice(1).map((hex, i) => (
                      <span
                        key={i}
                        className="h-2.5 w-2.5 rounded-full border border-black/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                )}
                <span className="truncate">{opt.shortLabel}</span>
              </button>
            );
          })}

          {/* 8th slot: Personal Custom Theme */}
          <button
            type="button"
            onClick={() => {
              if (!customTheme || theme === 'custom') {
                onOpenCustomTheme();
              } else {
                onChangeTheme('custom');
              }
            }}
            className={`flex min-h-[46px] items-center gap-2 rounded-xl border p-1.5 text-left text-xs font-bold transition-all ${
              theme === 'custom'
                ? 'theme-accent-box ring-2 ring-emerald-400/40'
                : 'theme-panel hover:opacity-90'
            }`}
          >
            {customTheme?.imageDataUrl ? (
              <img
                src={customTheme.imageDataUrl}
                alt={customTheme.name}
                referrerPolicy="no-referrer"
                className="h-8 w-10 rounded-lg object-cover border border-black/20 shrink-0"
              />
            ) : customTheme ? (
              <span
                className="flex h-8 w-10 items-center justify-center -space-x-1 rounded-lg border border-white/15 shrink-0"
                style={{ backgroundColor: customTheme.backgroundColor }}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/25"
                  style={{ backgroundColor: customTheme.accentColor }}
                />
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/25"
                  style={{ backgroundColor: customTheme.secondaryColor }}
                />
              </span>
            ) : (
              <span className="theme-accent-box flex h-8 w-10 items-center justify-center rounded-lg shrink-0">
                <Plus className="h-4 w-4" />
              </span>
            )}
            <span className="truncate">
              {customTheme ? customTheme.name : 'Create Own'}
            </span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Editorial Hero & Rules Summary (Frosted Glass Card for high readability) */}
        <section className="glass-surface rounded-3xl p-6 sm:p-8 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-wider theme-accent-text">
            Play Together · Or Generate a Paper-Game Ticket
          </p>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight theme-text sm:text-5xl [text-wrap:balance]">
            Bingo &amp; Housie, straight in your browser.
          </h1>
          <p className="mt-4 text-base leading-relaxed theme-text-soft">
            Host an online room with a link or QR code, join a friend&apos;s
            game, or generate a quick ticket to play along with friends using
            paper tickets in the same room.
          </p>

          <div
            className="mt-8 space-y-4 border-t pt-6"
            style={{ borderColor: 'var(--surface-border)' }}
          >
            <div className="flex items-start gap-3.5">
              <div className="theme-accent-box flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <Grid3X3 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold theme-text">
                  Bingo 25 · Take Turns Picking (2–4 Players)
                </h2>
                <p className="mt-1 text-sm theme-text-muted">
                  Every player takes a turn picking an uncalled number from
                  1–25 right on their 5×5 ticket.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="theme-secondary-box flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <Hash className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold theme-text">
                  Housie / Tambola 99 · Host Draws Numbers (2–100 Players)
                </h2>
                <p className="mt-1 text-sm theme-text-muted">
                  Classic 3×9 tickets with 15 numbers. Host draws numbers one by
                  one or with an auto-draw timer, with up to 5 prizes per line
                  or Full House.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="theme-accent-box flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold theme-text">
                  Ticket Only Mode (Play With Paper Players)
                </h2>
                <p className="mt-1 text-sm theme-text-muted">
                  No room needed! Generate a Bingo or Housie ticket and tap any
                  number as it&apos;s called out loud in the room.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Entry Card */}
        <section className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="glass-surface rounded-3xl p-5 sm:p-8"
          >
            {/* Segmented Tabs: Create vs Join vs Ticket Only */}
            <div
              role="tablist"
              aria-label="Play mode"
              className="theme-panel grid grid-cols-3 gap-1.5 rounded-2xl p-1.5"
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
                className={`min-h-[44px] rounded-xl px-2 sm:px-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                  activeTab === 'CREATE'
                    ? 'theme-cta'
                    : 'theme-text-muted hover:opacity-85'
                }`}
              >
                Create Room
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
                className={`min-h-[44px] rounded-xl px-2 sm:px-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                  activeTab === 'JOIN'
                    ? 'theme-cta'
                    : 'theme-text-muted hover:opacity-85'
                }`}
              >
                Join Room
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'SOLO'}
                onClick={() => {
                  setActiveTab('SOLO');
                  setLocalValidationError(null);
                  onClearError();
                }}
                className={`min-h-[44px] rounded-xl px-2 sm:px-3 text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                  activeTab === 'SOLO'
                    ? 'theme-cta'
                    : 'theme-text-muted hover:opacity-85'
                }`}
              >
                Ticket Only
              </button>
            </div>

            {/* Invited via QR / Link Banner */}
            {initialRoomCode && activeTab === 'JOIN' && (
              <div className="theme-accent-box mt-5 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <QrCode className="h-4 w-4 shrink-0" />
                  <span>Invited to Room {joinRoomId || initialRoomCode}</span>
                </div>
                <p className="mt-1 text-xs theme-text-soft">
                  Enter your name below and tap <strong>Join Room</strong> to
                  enter the table.
                </p>
              </div>
            )}

            {/* Display Name (only for Create / Join online rooms) */}
            {activeTab !== 'SOLO' && (
              <div className="mt-5">
                <label
                  htmlFor="display-name"
                  className="block text-sm font-semibold theme-text"
                >
                  Your Display Name
                </label>
                <input
                  id="display-name"
                  type="text"
                  maxLength={24}
                  autoFocus={Boolean(initialRoomCode)}
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    setLocalValidationError(null);
                  }}
                  placeholder="e.g. Alex, Maya, Sam"
                  disabled={isBusy}
                  className="theme-input mt-2 w-full min-h-[48px] rounded-2xl px-4 text-base focus:outline-none focus:ring-2 focus:ring-emerald-400/50 disabled:opacity-60"
                />
              </div>
            )}

            {activeTab === 'CREATE' ? (
              <div className="mt-6 space-y-6">
                {/* Room Name */}
                <div>
                  <label
                    htmlFor="room-name"
                    className="block text-sm font-semibold theme-text"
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
                    className="theme-input mt-2 w-full min-h-[48px] rounded-2xl px-4 text-base focus:outline-none focus:ring-2 focus:ring-emerald-400/50 disabled:opacity-60"
                  />
                </div>

                {/* Game Mode Selector */}
                <div>
                  <span className="block text-sm font-semibold theme-text">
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
                            selected ? 'theme-accent-box' : 'theme-panel'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="font-display text-base font-bold theme-text">
                              {cfg.shortLabel}
                            </span>
                            <span className="text-xs font-mono font-bold theme-accent-text tabular-nums">
                              {cfg.minPlayers}–{cfg.maxPlayers} players
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed theme-text-muted">
                            {cfg.ticketDescription}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed theme-text-soft">
                            {cfg.turnRuleDescription}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Housie Winning Prizes Selector AT ROOM CREATION */}
                {mode === 'HOUSIE_99' && (
                  <div className="theme-panel rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Trophy className="h-4 w-4 theme-secondary-text" />
                        <span className="text-sm font-bold theme-text">
                          Housie Winning Prizes (Up to 5 Each)
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold theme-accent-text tabular-nums">
                        {totalHousiePrizes}{' '}
                        {totalHousiePrizes === 1 ? 'Prize' : 'Prizes'}
                      </span>
                    </div>

                    <p className="text-xs theme-text-muted">
                      Great for large groups — add up to 5 Full Houses, 5 Jaldi
                      5s, and 5 winners for each line.
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: '1 Each', val: 1 },
                        { label: '3 Each', val: 3 },
                        { label: '5 Each (Max)', val: 5 },
                      ].map((preset) => {
                        const active =
                          housiePrizeLimits.FULL_HOUSE === preset.val &&
                          housiePrizeLimits.EARLY_FIVE === preset.val &&
                          housiePrizeLimits.TOP_LINE === preset.val &&
                          housiePrizeLimits.MIDDLE_LINE === preset.val &&
                          housiePrizeLimits.BOTTOM_LINE === preset.val;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => applyPrizePreset(preset.val)}
                            className={`min-h-[40px] rounded-xl border px-2.5 text-xs font-bold transition-all ${
                              active ? 'theme-accent-box' : 'theme-input'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    <ul className="space-y-2">
                      {HOUSIE_CREATION_ROWS.map((row) => {
                        const count = housiePrizeLimits[row.key];
                        return (
                          <li
                            key={row.key}
                            className="theme-input flex items-center justify-between gap-3 rounded-xl px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold theme-text truncate">
                                {row.label}
                              </div>
                              <div className="text-[11px] theme-text-muted">
                                {row.hint}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={count <= row.min}
                                onClick={() => stepPrize(row.key, -1, row.min)}
                                aria-label={`Decrease ${row.label}`}
                                className="theme-panel inline-flex h-9 w-9 items-center justify-center rounded-lg disabled:opacity-30"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-6 text-center font-mono text-sm font-extrabold theme-accent-text tabular-nums">
                                {count}
                              </span>
                              <button
                                type="button"
                                disabled={count >= 5}
                                onClick={() => stepPrize(row.key, 1, row.min)}
                                aria-label={`Increase ${row.label}`}
                                className="theme-panel inline-flex h-9 w-9 items-center justify-center rounded-lg disabled:opacity-30"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Room Privacy Selector */}
                <div>
                  <span className="block text-sm font-semibold theme-text">
                    Room Privacy
                  </span>
                  <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPrivacy('PUBLIC')}
                      disabled={isBusy}
                      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all min-h-[44px] ${
                        privacy === 'PUBLIC' ? 'theme-accent-box' : 'theme-panel'
                      }`}
                    >
                      <Globe className="mt-0.5 h-5 w-5 shrink-0" />
                      <div>
                        <div className="text-sm font-bold theme-text">
                          Public Room
                        </div>
                        <div className="mt-0.5 text-xs theme-text-muted">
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
                          ? 'theme-secondary-box'
                          : 'theme-panel'
                      }`}
                    >
                      <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                      <div>
                        <div className="text-sm font-bold theme-text">
                          Private Room
                        </div>
                        <div className="mt-0.5 text-xs theme-text-muted">
                          6-character Room ID plus 4-digit Access Key.
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : activeTab === 'JOIN' ? (
              <div className="mt-6 space-y-5">
                {/* Room ID Input + Scan QR Button */}
                <div>
                  <label
                    htmlFor="join-room-id"
                    className="block text-sm font-semibold theme-text"
                  >
                    6-Character Room ID
                  </label>
                  <div className="mt-2 flex items-stretch gap-2.5">
                    <input
                      id="join-room-id"
                      type="text"
                      maxLength={6}
                      value={joinRoomId}
                      onChange={(e) => {
                        setJoinRoomId(
                          e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                        );
                        setLocalValidationError(null);
                        onClearError();
                      }}
                      placeholder="e.g. K7M9P2"
                      disabled={isBusy}
                      className="theme-input min-w-0 flex-1 min-h-[52px] rounded-2xl px-4 font-mono text-xl font-bold tracking-[0.25em] uppercase placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-emerald-400/50 disabled:opacity-60"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setLocalValidationError(null);
                        onClearError();
                        setScannerOpen(true);
                      }}
                      className="theme-accent-box inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-2xl px-4 text-xs font-bold transition-colors hover:opacity-90 active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
                    >
                      <QrCode className="h-4 w-4" />
                      <span>Scan QR</span>
                    </button>
                  </div>
                </div>

                {/* Private Access Key prompt or optional field */}
                {connectionPhase === 'NEEDS_ACCESS_KEY' && pendingAuthInfo ? (
                  <div className="theme-secondary-box rounded-2xl p-4">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <KeyRound className="h-4 w-4 shrink-0" />
                      <span>
                        {pendingAuthInfo.roomName} requires a 4-digit Access Key
                      </span>
                    </div>
                    <p className="mt-1 text-xs theme-text-soft">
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
                      className="theme-input mt-3 w-full min-h-[48px] rounded-xl px-4 font-mono text-lg font-bold tracking-[0.35em] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="optional-access-key"
                      className="flex items-center justify-between text-sm font-semibold theme-text"
                    >
                      <span>Access Key</span>
                      <span className="text-xs font-normal theme-text-muted">
                        Only for Private Rooms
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
                      className="theme-input mt-2 w-full min-h-[48px] rounded-2xl px-4 font-mono text-base font-semibold tracking-[0.25em] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-emerald-400/50 disabled:opacity-60"
                    />
                  </div>
                )}

                {/* How to Play Rules Card inside Join Room */}
                <div className="theme-panel rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold theme-text">
                    <BookOpen className="h-4 w-4 theme-accent-text shrink-0" />
                    <span>How to Play — Game Rules</span>
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed theme-text-soft">
                    <li>
                      <strong className="theme-text">1. Get Your Ticket:</strong>{' '}
                      Once you join, you get a unique ticket. You can shuffle
                      for a new one before the Host starts.
                    </li>
                    <li>
                      <strong className="theme-text">2. Bingo 25 (1–25):</strong>{' '}
                      Players take turns picking numbers right on their 5×5
                      ticket. Win by finishing any straight line (across, down,
                      or diagonal), Four Corners, all 5 lines (B-I-N-G-O), or
                      Full House.
                    </li>
                    <li>
                      <strong className="theme-text">
                        3. Housie / Tambola 99 (1–99):
                      </strong>{' '}
                      The Host draws numbers 1–99. Tap matching numbers on your
                      3×9 ticket (or switch on Auto-Mark). Win Jaldi 5, Top /
                      Middle / Bottom Line, or Full House!
                    </li>
                    <li>
                      <strong className="theme-text">4. Claim Your Win:</strong>{' '}
                      As soon as a winning pattern is complete, tap{' '}
                      <strong className="theme-accent-text">CLAIM WIN!</strong>{' '}
                      before someone else takes the prize slot.
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              /* SOLO / PAPER-TICKET MODE */
              <div className="mt-6 space-y-5">
                <div className="theme-accent-box rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Ticket className="h-4 w-4 shrink-0" />
                    <span>Play With People Using Paper Tickets</span>
                  </div>
                  <p className="mt-1 text-xs theme-text-soft">
                    No room code needed. Generate your ticket below, then tap
                    numbers as they are called out loud in your room.
                  </p>
                </div>

                <div>
                  <span className="block text-sm font-semibold theme-text">
                    Choose Ticket Type
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    {(['BINGO_25', 'HOUSIE_99'] as GameMode[]).map((mKey) => {
                      const cfg = MODE_CONFIGS[mKey];
                      const selected = soloMode === mKey;
                      return (
                        <button
                          key={mKey}
                          type="button"
                          onClick={() => handleSoloModeChange(mKey)}
                          className={`rounded-2xl border p-3.5 text-left transition-all ${
                            selected ? 'theme-accent-box' : 'theme-panel'
                          }`}
                        >
                          <div className="font-display text-sm font-bold theme-text">
                            {cfg.shortLabel}
                          </div>
                          <div className="mt-0.5 text-[11px] theme-text-muted">
                            {mKey === 'BINGO_25'
                              ? '5×5 grid (1–25)'
                              : '3×9 grid (1–99)'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="theme-panel rounded-2xl p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold theme-text">
                      Ticket Preview
                    </span>
                    <button
                      type="button"
                      onClick={handleShuffleSoloTicket}
                      className="theme-input inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold hover:opacity-85"
                    >
                      <Shuffle className="h-3.5 w-3.5 theme-accent-text" />
                      <span>Shuffle New Ticket</span>
                    </button>
                  </div>

                  {soloMode === 'BINGO_25' ? (
                    <BingoTicket
                      ticket={soloTicket as BingoTicketType}
                      calledSet={new Set()}
                      daubedSet={new Set()}
                      winningCellKeys={new Set()}
                      currentNumber={null}
                      previewMode
                      onCellTap={() => {}}
                    />
                  ) : (
                    <HousieTicket
                      ticket={soloTicket as HousieTicketType}
                      calledSet={new Set()}
                      daubedSet={new Set()}
                      winningCellKeys={new Set()}
                      currentNumber={null}
                      previewMode
                      onCellTap={() => {}}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Error Alert */}
            {shownError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/45 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-500"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{shownError}</span>
              </div>
            )}

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={isBusy}
              className="theme-cta mt-6 flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-base font-bold transition-all hover:brightness-105 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>
                    {connectionPhase === 'CREATING_ROOM'
                      ? 'Creating Room…'
                      : 'Joining Room…'}
                  </span>
                </>
              ) : activeTab === 'CREATE' ? (
                <>
                  <Users className="h-5 w-5" />
                  <span>Create Room</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              ) : activeTab === 'JOIN' ? (
                <>
                  <span>
                    {connectionPhase === 'NEEDS_ACCESS_KEY'
                      ? 'Check Key & Join'
                      : 'Join Room'}
                  </span>
                  <ArrowRight className="h-5 w-5" />
                </>
              ) : (
                <>
                  <Ticket className="h-5 w-5" />
                  <span>Play with This Ticket</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>
        </section>
      </div>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetectedRoomId={(scannedId) => {
          setJoinRoomId(scannedId);
          setActiveTab('JOIN');
          setLocalValidationError(null);
          onClearError();
          const trimmedName = displayName.trim();
          if (trimmedName) {
            saveDisplayName(trimmedName);
            onJoinRoom({
              displayName: trimmedName,
              roomId: scannedId,
              accessKey: accessKey.trim() || undefined,
            });
          } else {
            setLocalValidationError(
              `Room ${scannedId} scanned! Enter your name above and tap Join Room.`
            );
          }
        }}
      />
    </main>
  );
}
