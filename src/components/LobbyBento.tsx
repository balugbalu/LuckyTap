import { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Eye,
  EyeOff,
  Link2,
  Lock,
  Play,
  QrCode,
  Shuffle,
  Users,
  Globe,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  BingoTicket as BingoTicketType,
  GameTicket,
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
  onStartGame: () => void;
}

export function LobbyBento({
  roomState,
  myPlayerId,
  isHost,
  myTicket,
  hostAccessKey,
  onShuffleTicket,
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

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      {/* Bento Grid Lobby */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Bento Card 1: Room Invite & Access */}
        <section className="glass-surface rounded-3xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                {roomState.privacy === 'PUBLIC' ? (
                  <Globe className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Lock className="h-4 w-4 text-amber-400" />
                )}
                <span>
                  {roomState.privacy === 'PUBLIC' ? 'Public Room' : 'Private Room'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{cfg.shortLabel}</span>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                Round {roomState.roundNumber}
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
              {roomState.roomName}
            </h1>

            {/* Room Code Display */}
            <div className="mt-5 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-400">
                    Room ID
                  </div>
                  <div className="mt-0.5 font-mono text-3xl font-bold tracking-[0.2em] text-emerald-400 tabular-nums">
                    {roomState.roomId}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(roomState.roomId, 'CODE')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[0.1] whitespace-nowrap"
                >
                  {copiedType === 'CODE' ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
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
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
                  <div>
                    <div className="text-xs font-medium text-amber-300/90">
                      4-Digit Secret Access Key
                    </div>
                    <div className="mt-0.5 font-mono text-xl font-bold tracking-[0.25em] text-amber-300 tabular-nums">
                      {showKey ? hostAccessKey : '••••'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? 'Hide access key' : 'Show access key'}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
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
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 whitespace-nowrap"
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
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-4 sm:flex-row">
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
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Scan to Join Instantly</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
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
              className="flex w-full min-h-[48px] items-center justify-center gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-500/12 px-4 py-3 text-sm font-semibold text-emerald-300 transition-all hover:bg-emerald-500/20 active:scale-[0.99]"
            >
              {copiedType === 'LINK' ? (
                <>
                  <Check className="h-4 w-4 text-emerald-300" />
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
              <h2 className="font-display text-lg font-bold text-white">
                Your Ticket Preview
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {cfg.ticketDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={onShuffleTicket}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-white/[0.12] active:scale-[0.98] whitespace-nowrap"
            >
              <Shuffle className="h-4 w-4 text-emerald-400" />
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
        <section className="glass-surface rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-emerald-400" />
              <h2 className="font-display text-lg font-bold text-white">
                Connected Players
              </h2>
            </div>
            <div className="text-sm font-mono font-semibold text-slate-300 tabular-nums">
              {connectedPlayers.length} / {cfg.maxPlayers}{' '}
              <span className="font-sans text-xs font-normal text-slate-400">
                (min {cfg.minPlayers})
              </span>
            </div>
          </div>

          {/* Capacity progress bar */}
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/80">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                canStart ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              style={{
                width: `${Math.min(
                  100,
                  Math.max(6, (connectedPlayers.length / cfg.minPlayers) * 100)
                )}%`,
              }}
            />
          </div>

          <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {roomState.players.map((player) => {
              const isMe = player.id === myPlayerId;
              return (
                <li
                  key={player.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 ${
                    isMe
                      ? 'border-emerald-400/35 bg-emerald-500/10'
                      : 'border-white/[0.07] bg-slate-950/45'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold ${
                        player.isHost
                          ? 'bg-amber-400/20 text-amber-300'
                          : 'bg-white/[0.08] text-slate-200'
                      }`}
                    >
                      {player.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-white truncate">
                        <span className="truncate">{player.name}</span>
                        {isMe && (
                          <span className="text-xs font-normal text-emerald-300">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">
                        {player.isHost ? 'Host' : 'Player'} ·{' '}
                        {player.connected ? 'Connected' : 'Reconnecting'}
                      </div>
                    </div>
                  </div>
                  {player.isHost && (
                    <Crown
                      className="h-4 w-4 shrink-0 text-amber-400"
                      aria-label="Room Host"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Bento Card 4: Match Controls & Start Validation */}
        <section className="glass-surface rounded-3xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Match Rules
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {cfg.turnRuleDescription}
            </p>
            <div className="mt-4 border-t border-white/[0.08] pt-4 text-xs text-slate-400 space-y-1.5">
              {roomState.mode === 'BINGO_25' ? (
                <>
                  <p className="font-semibold text-slate-200">
                    Winning Patterns (Bingo 25):
                  </p>
                  <p>
                    Horizontal Line · Vertical Line · Diagonal Line · 5 Straight
                    Lines (BINGO) · Four Corners · Full House
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-slate-200">
                    Winning Patterns (Housie 99):
                  </p>
                  <p>Early Five · Top Line · Middle Line · Bottom Line · Full House</p>
                </>
              )}
            </div>
          </div>

          <div className="mt-6">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={onStartGame}
                  disabled={!canStart}
                  className="flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-emerald-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Start Game</span>
                </button>
                <p className="mt-2.5 text-center text-xs text-slate-400">
                  {canStart
                    ? `Ready to launch with ${connectedPlayers.length} players.`
                    : `Need ${playersNeeded} more ${
                        playersNeeded === 1 ? 'player' : 'players'
                      } to start (minimum ${cfg.minPlayers}).`}
                </p>
              </>
            ) : (
              <div className="rounded-2xl border border-white/[0.08] bg-slate-950/50 p-4 text-center">
                <p className="text-sm font-semibold text-slate-200">
                  Waiting for Host to start the match
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {canStart
                    ? 'Minimum player requirement met.'
                    : `Waiting for at least ${cfg.minPlayers} players (${connectedPlayers.length}/${cfg.minPlayers}).`}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
