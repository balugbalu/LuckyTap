import { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Lock,
  Minus,
  Play,
  Plus,
  QrCode,
  Shuffle,
  Trophy,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  BingoTicket as BingoTicketType,
  DEFAULT_HOUSIE_PRIZE_LIMITS,
  GameTicket,
  HousiePatternId,
  HousiePrizeLimits,
  HousieTicket as HousieTicketType,
  MODE_CONFIGS,
  PublicRoomState,
} from '../types/game';
import { BingoTicket } from './BingoTicket';
import { HousieTicket } from './HousieTicket';

interface LobbyBentoProps {
  roomState: PublicRoomState;
  myPlayerId: string;
  isHost: boolean;
  myTicket: GameTicket;
  hostAccessKey: string | null;
  onShuffleTicket: () => void;
  onUpdateHousiePrizeLimits: (limits: HousiePrizeLimits) => void;
  onStartGame: () => void;
}

const HOUSIE_PRIZE_ROWS: {
  key: HousiePatternId;
  label: string;
  hint: string;
  min: number;
}[] = [
  { key: 'FULL_HOUSE', label: 'Full House', hint: 'All 15 numbers', min: 1 },
  {
    key: 'EARLY_FIVE',
    label: 'Jaldi 5 (Early Five)',
    hint: 'Any 5 numbers',
    min: 0,
  },
  { key: 'TOP_LINE', label: 'Top Line', hint: 'Top row (5 numbers)', min: 0 },
  {
    key: 'MIDDLE_LINE',
    label: 'Middle Line',
    hint: 'Middle row (5 numbers)',
    min: 0,
  },
  {
    key: 'BOTTOM_LINE',
    label: 'Bottom Line',
    hint: 'Bottom row (5 numbers)',
    min: 0,
  },
];

const BINGO_CRITERIA_ITEMS = [
  'Horizontal Line',
  'Vertical Line',
  'Diagonal Line',
  '5 Straight Lines (BINGO)',
  'Four Corners',
  'Full House',
];

export function LobbyBento({
  roomState,
  myPlayerId,
  isHost,
  myTicket,
  hostAccessKey,
  onShuffleTicket,
  onUpdateHousiePrizeLimits,
  onStartGame,
}: LobbyBentoProps) {
  const [copiedType, setCopiedType] = useState<'CODE' | 'LINK' | 'KEY' | null>(
    null
  );
  const [showKey, setShowKey] = useState(true);

  const cfg = MODE_CONFIGS[roomState.mode];
  const connectedPlayers = roomState.players.filter((p) => p.connected);
  const canStart = connectedPlayers.length >= cfg.minPlayers;
  const playersNeeded = Math.max(0, cfg.minPlayers - connectedPlayers.length);

  const limits = roomState.housiePrizeLimits ?? DEFAULT_HOUSIE_PRIZE_LIMITS;
  const totalPrizes =
    limits.FULL_HOUSE +
    limits.EARLY_FIVE +
    limits.TOP_LINE +
    limits.MIDDLE_LINE +
    limits.BOTTOM_LINE;

  const inviteUrl = (() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', roomState.roomId);
      return url.toString();
    } catch {
      return `?room=${roomState.roomId}`;
    }
  })();

  const handleCopy = async (text: string, kind: 'CODE' | 'LINK' | 'KEY') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {}
  };

  const applyPreset = (val: number) => {
    onUpdateHousiePrizeLimits({
      FULL_HOUSE: val,
      EARLY_FIVE: val,
      TOP_LINE: val,
      MIDDLE_LINE: val,
      BOTTOM_LINE: val,
    });
  };

  const stepPrize = (key: HousiePatternId, delta: number, min: number) => {
    const next = Math.max(min, Math.min(5, limits[key] + delta));
    onUpdateHousiePrizeLimits({ ...limits, [key]: next });
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8 space-y-5">
      {/* TOP SECTION ALWAYS: Winning Criteria & Match Start */}
      <section className="glass-surface rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 theme-secondary-text shrink-0" />
                <h2 className="font-display text-lg font-bold theme-text">
                  Winning Criteria ({cfg.shortLabel})
                </h2>
              </div>
              {roomState.mode === 'HOUSIE_99' && (
                <span className="theme-accent-box rounded-xl px-3 py-1 font-mono text-xs font-bold tabular-nums">
                  {totalPrizes} Total {totalPrizes === 1 ? 'Prize' : 'Prizes'}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm theme-text-soft">
              {cfg.turnRuleDescription}
            </p>

            {roomState.mode === 'BINGO_25' ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {BINGO_CRITERIA_ITEMS.map((item) => (
                  <div
                    key={item}
                    className="theme-panel rounded-2xl px-3 py-2.5 text-xs font-semibold theme-text"
                  >
                    {item}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {isHost && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold theme-text-muted mr-1">
                      Quick Presets:
                    </span>
                    {[
                      { label: '1 Each', val: 1 },
                      { label: '3 Each', val: 3 },
                      { label: '5 Each (Max)', val: 5 },
                    ].map((preset) => {
                      const active =
                        limits.FULL_HOUSE === preset.val &&
                        limits.EARLY_FIVE === preset.val &&
                        limits.TOP_LINE === preset.val &&
                        limits.MIDDLE_LINE === preset.val &&
                        limits.BOTTOM_LINE === preset.val;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyPreset(preset.val)}
                          className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold transition-all ${
                            active ? 'theme-accent-box' : 'theme-panel'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                  {HOUSIE_PRIZE_ROWS.map((row) => {
                    const count = limits[row.key];
                    return (
                      <div
                        key={row.key}
                        className="theme-panel flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold theme-text truncate">
                            {row.label}
                          </div>
                          <div className="text-[11px] theme-text-muted">
                            {row.hint}
                          </div>
                        </div>

                        {isHost ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={count <= row.min}
                              onClick={() => stepPrize(row.key, -1, row.min)}
                              aria-label={`Decrease ${row.label}`}
                              className="theme-input inline-flex h-9 w-9 items-center justify-center rounded-lg disabled:opacity-30"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center font-mono text-sm font-extrabold theme-accent-text tabular-nums">
                              {count}
                            </span>
                            <button
                              type="button"
                              disabled={count >= 5}
                              onClick={() => stepPrize(row.key, 1, row.min)}
                              aria-label={`Increase ${row.label}`}
                              className="theme-input inline-flex h-9 w-9 items-center justify-center rounded-lg disabled:opacity-30"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`font-mono text-xs font-extrabold tabular-nums shrink-0 ${
                              count > 0 ? 'theme-accent-text' : 'theme-text-muted'
                            }`}
                          >
                            {count === 0
                              ? 'Off'
                              : `${count} ${count === 1 ? 'win' : 'wins'}`}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Start Game CTA / Waiting Status */}
          <div className="w-full lg:w-64 shrink-0 flex flex-col justify-center">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={onStartGame}
                  disabled={!canStart}
                  className="theme-cta flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-base font-bold transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Start Game</span>
                </button>
                <p className="mt-2 text-center text-xs theme-text-muted">
                  {canStart
                    ? `Ready with ${connectedPlayers.length} players.`
                    : `Need ${playersNeeded} more ${
                        playersNeeded === 1 ? 'player' : 'players'
                      } (min ${cfg.minPlayers}).`}
                </p>
              </>
            ) : (
              <div className="theme-panel rounded-2xl p-4 text-center">
                <p className="text-sm font-bold theme-text">
                  Waiting for Host to start
                </p>
                <p className="mt-1 text-xs theme-text-muted">
                  {canStart
                    ? `${connectedPlayers.length} players ready.`
                    : `Waiting for at least ${cfg.minPlayers} players (${connectedPlayers.length}/${cfg.minPlayers}).`}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bento Grid Lobby */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Bento Card 1: Room Invite & Access */}
        <section className="glass-surface rounded-3xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold theme-text-muted">
                {roomState.privacy === 'PUBLIC' ? (
                  <Globe className="h-4 w-4 theme-accent-text" />
                ) : (
                  <Lock className="h-4 w-4 theme-secondary-text" />
                )}
                <span>
                  {roomState.privacy === 'PUBLIC' ? 'Public Room' : 'Private Room'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{cfg.shortLabel}</span>
              </div>
              <span className="text-xs font-mono theme-text-muted tabular-nums">
                Round {roomState.roundNumber}
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight theme-text">
              {roomState.roomName}
            </h1>

            {/* Room Code Display */}
            <div className="theme-panel mt-5 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium theme-text-muted">
                    Room ID
                  </div>
                  <div className="mt-0.5 font-mono text-3xl font-bold tracking-[0.2em] theme-accent-text tabular-nums">
                    {roomState.roomId}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(roomState.roomId, 'CODE')}
                  className="theme-input inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-85 whitespace-nowrap"
                >
                  {copiedType === 'CODE' ? (
                    <>
                      <Check className="h-4 w-4 theme-accent-text" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy ID</span>
                    </>
                  )}
                </button>
              </div>

              {/* Private Access Key for Host */}
              {roomState.privacy === 'PRIVATE' && isHost && hostAccessKey && (
                <div
                  className="mt-4 flex items-center justify-between gap-3 border-t pt-3.5"
                  style={{ borderColor: 'var(--panel-border)' }}
                >
                  <div>
                    <div className="text-xs font-semibold theme-secondary-text">
                      4-Digit Secret Access Key
                    </div>
                    <div className="mt-0.5 font-mono text-xl font-bold tracking-[0.25em] theme-secondary-text tabular-nums">
                      {showKey ? hostAccessKey : '••••'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? 'Hide access key' : 'Show access key'}
                      className="theme-input inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(hostAccessKey, 'KEY')}
                      className="theme-secondary-box inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap"
                    >
                      {copiedType === 'KEY' ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copy Key</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* QR Code & One-Click Shareable Invite Link */}
          <div className="mt-4 space-y-3">
            <div className="theme-panel flex flex-col items-center gap-4 rounded-2xl p-4 sm:flex-row">
              <div className="shrink-0 rounded-2xl bg-white p-2.5 shadow-lg">
                <QRCodeSVG
                  value={inviteUrl}
                  size={104}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#0B0F19"
                />
              </div>
              <div className="text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold theme-accent-text">
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Scan to Join Instantly</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed theme-text-muted">
                  Point any phone camera at this QR code to open the invite link
                  {roomState.privacy === 'PRIVATE'
                    ? ' and enter the 4-digit key.'
                    : ' directly.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(inviteUrl, 'LINK')}
              className="theme-accent-box flex w-full min-h-[48px] items-center justify-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-bold transition-all hover:opacity-90 active:scale-[0.99]"
            >
              {copiedType === 'LINK' ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Invite Link Copied to Clipboard</span>
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4" />
                  <span>
                    {roomState.privacy === 'PUBLIC'
                      ? 'Copy Shareable Invite Link'
                      : 'Copy Room Link (Share Key Separately)'}
                  </span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Bento Card 2: Your Ticket Preview + Shuffle */}
        <section className="glass-surface rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold theme-text">
                Your Ticket Preview
              </h2>
              <p className="mt-0.5 text-xs theme-text-muted">
                {cfg.ticketDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={onShuffleTicket}
              className="theme-panel inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all hover:opacity-85 active:scale-[0.98] whitespace-nowrap"
            >
              <Shuffle className="h-4 w-4 theme-accent-text" />
              <span>Shuffle New Ticket</span>
            </button>
          </div>

          <div className="mt-5">
            {roomState.mode === 'BINGO_25' ? (
              <BingoTicket
                ticket={myTicket as BingoTicketType}
                calledSet={new Set()}
                daubedSet={new Set()}
                winningCellKeys={new Set()}
                currentNumber={null}
                previewMode
                onCellTap={() => {}}
              />
            ) : (
              <HousieTicket
                ticket={myTicket as HousieTicketType}
                calledSet={new Set()}
                daubedSet={new Set()}
                winningCellKeys={new Set()}
                currentNumber={null}
                previewMode
                onCellTap={() => {}}
              />
            )}
          </div>
        </section>

        {/* Bento Card 3: Live Player Roster */}
        <section className="glass-surface rounded-3xl p-5 sm:p-6 lg:col-span-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 theme-accent-text" />
              <h2 className="font-display text-lg font-bold theme-text">
                Connected Players
              </h2>
            </div>
            <div className="text-sm font-mono font-semibold theme-text-soft tabular-nums">
              {connectedPlayers.length} / {cfg.maxPlayers}{' '}
              <span className="font-sans text-xs font-normal theme-text-muted">
                (min {cfg.minPlayers})
              </span>
            </div>
          </div>

          {/* Capacity progress bar */}
          <div className="theme-panel mt-3 h-2 w-full overflow-hidden rounded-full">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                background: canStart ? 'var(--accent)' : 'var(--secondary)',
                width: `${Math.min(
                  100,
                  Math.max(6, (connectedPlayers.length / cfg.minPlayers) * 100)
                )}%`,
              }}
            />
          </div>

          <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {roomState.players.map((player) => {
              const isMe = player.id === myPlayerId;
              return (
                <li
                  key={player.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 ${
                    isMe ? 'theme-accent-box' : 'theme-panel'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold ${
                        player.isHost ? 'theme-secondary-box' : 'theme-input'
                      }`}
                    >
                      {player.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-bold theme-text truncate">
                        <span className="truncate">{player.name}</span>
                        {isMe && (
                          <span className="text-xs font-semibold theme-accent-text">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-xs theme-text-muted">
                        {player.isHost ? 'Host' : 'Player'} ·{' '}
                        {player.connected ? 'Connected' : 'Reconnecting'}
                      </div>
                    </div>
                  </div>
                  {player.isHost && (
                    <Crown
                      className="h-4 w-4 shrink-0 theme-secondary-text"
                      aria-label="Room Host"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}
