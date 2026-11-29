import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Peer, { DataConnection } from 'peerjs';
import confetti from 'canvas-confetti';
import {
  ClientMessage,
  ConnectionPhase,
  DEFAULT_HOUSIE_PRIZE_LIMITS,
  GameMode,
  GameTicket,
  HostMessage,
  HousiePatternId,
  HousiePrizeLimits,
  MODE_CONFIGS,
  PATTERN_LABELS,
  PatternId,
  PlayerInfo,
  PublicRoomState,
  RoomPrivacy,
  SharedThemePayload,
  WinnerRecord,
} from '../types/game';
import {
  CustomThemeConfig,
  DEFAULT_CUSTOM_THEME,
  isValidHexColor,
} from '../types/theme';
import {
  drawCryptoRandomNumber,
  generateAccessKey,
  generateRoomId,
  generateTicketForMode,
  getTicketNumbers,
  isTicketValidForMode,
  toPeerId,
  verifyWinClaim,
} from '../utils/tickets';
import { soundEngine } from '../utils/sound';

const PEER_CONFIG = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
    ],
  },
};

export interface ToastItem {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'error';
}

function getOrCreateClientToken(): string {
  const key = 'velvetcall_client_token';
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const token = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, token);
    return token;
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function usePeerRoom() {
  const [connectionPhase, setConnectionPhase] = useState<ConnectionPhase>('IDLE');
  const [roomState, setRoomState] = useState<PublicRoomState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [myTicket, setMyTicket] = useState<GameTicket | null>(null);
  const [daubedNumbers, setDaubedNumbers] = useState<number[]>([]);
  const [autoDaub, setAutoDaub] = useState<boolean>(false);
  const [hostAccessKey, setHostAccessKey] = useState<string | null>(null);
  const [pendingAuthInfo, setPendingAuthInfo] = useState<{
    roomId: string;
    roomName: string;
    mode: GameMode;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [latestWinnerBanner, setLatestWinnerBanner] = useState<WinnerRecord | null>(null);
  const [sharedRoomThemes, setSharedRoomThemes] = useState<SharedThemePayload[]>([]);

  // Refs for authoritative Host operations
  const peerRef = useRef<Peer | null>(null);
  const isHostRef = useRef<boolean>(false);
  const hostConnRef = useRef<DataConnection | null>(null); // client -> host
  const clientConnsRef = useRef<Map<string, DataConnection>>(new Map()); // playerId -> conn
  const tokenToPlayerIdRef = useRef<Map<string, string>>(new Map()); // clientToken -> playerId
  const ticketsByPlayerIdRef = useRef<Map<string, GameTicket>>(new Map());
  const stateRef = useRef<PublicRoomState | null>(null);
  const secretKeyRef = useRef<string | null>(null);
  const prevWinnersCountRef = useRef<number>(0);
  const prevCallCountRef = useRef<number>(0);
  const prevTurnPlayerRef = useRef<string | null>(null);
  const clientTokenRef = useRef<string>(getOrCreateClientToken());
  const pendingPickedDaubRef = useRef<Set<number>>(new Set());

  const pushToast = useCallback(
    (message: string, variant: 'info' | 'success' | 'error' = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const fireVictoryCelebration = useCallback(() => {
    soundEngine.playWin();
    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.62 },
        colors: ['#10B981', '#F59E0B', '#FB7185', '#38BDF8', '#F8FAFC'],
      });
      setTimeout(() => {
        confetti({
          particleCount: 55,
          angle: 60,
          spread: 55,
          origin: { x: 0.1, y: 0.7 },
          colors: ['#10B981', '#F59E0B', '#FB7185'],
        });
        confetti({
          particleCount: 55,
          angle: 120,
          spread: 55,
          origin: { x: 0.9, y: 0.7 },
          colors: ['#10B981', '#F59E0B', '#FB7185'],
        });
      }, 220);
    } catch {
      // Ignore confetti errors in headless contexts
    }
  }, []);

  const broadcastState = useCallback((nextState: PublicRoomState) => {
    stateRef.current = nextState;
    setRoomState(nextState);
    const msg: HostMessage = { type: 'STATE_SYNC', state: nextState };
    clientConnsRef.current.forEach((conn) => {
      if (conn.open) {
        conn.send(msg);
      }
    });
  }, []);

  const destroyPeer = useCallback(() => {
    if (hostConnRef.current) {
      try {
        hostConnRef.current.close();
      } catch {}
      hostConnRef.current = null;
    }
    clientConnsRef.current.forEach((conn) => {
      try {
        conn.close();
      } catch {}
    });
    clientConnsRef.current.clear();
    tokenToPlayerIdRef.current.clear();
    ticketsByPlayerIdRef.current.clear();

    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {}
      peerRef.current = null;
    }
  }, []);

  const leaveRoom = useCallback(() => {
    destroyPeer();
    isHostRef.current = false;
    stateRef.current = null;
    secretKeyRef.current = null;
    prevWinnersCountRef.current = 0;
    prevCallCountRef.current = 0;
    prevTurnPlayerRef.current = null;
    setRoomState(null);
    setMyPlayerId(null);
    setMyTicket(null);
    setDaubedNumbers([]);
    setAutoDaub(false);
    setHostAccessKey(null);
    setPendingAuthInfo(null);
    setErrorMessage(null);
    setLatestWinnerBanner(null);
    setSharedRoomThemes([]);
    setConnectionPhase('IDLE');

    // Clean ?room= param from URL without reloading
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('room')) {
        url.searchParams.delete('room');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {}
  }, [destroyPeer]);

  useEffect(() => {
    return () => {
      destroyPeer();
    };
  }, [destroyPeer]);

  // Trigger audio cues & winner confetti when synced state changes
  useEffect(() => {
    if (!roomState) return;

    if (roomState.calledNumbers.length > prevCallCountRef.current) {
      soundEngine.playCall();
    }
    prevCallCountRef.current = roomState.calledNumbers.length;

    if (
      roomState.phase === 'PLAYING' &&
      roomState.mode === 'BINGO_25' &&
      roomState.activeTurnPlayerId === myPlayerId &&
      prevTurnPlayerRef.current !== myPlayerId
    ) {
      soundEngine.playTurnCue();
    }
    prevTurnPlayerRef.current = roomState.activeTurnPlayerId;

    if (roomState.winners.length > prevWinnersCountRef.current) {
      const newest = roomState.winners[roomState.winners.length - 1];
      setLatestWinnerBanner(newest);
      fireVictoryCelebration();
    } else if (roomState.winners.length === 0) {
      setLatestWinnerBanner(null);
    }
    prevWinnersCountRef.current = roomState.winners.length;
  }, [roomState, myPlayerId, fireVictoryCelebration]);

  // Auto-Daub synchronization whenever calledNumbers or autoDaub changes
  useEffect(() => {
    if (!roomState || !myTicket || roomState.phase === 'LOBBY') return;

    // Daub numbers the player just picked directly on their Bingo 25 ticket
    if (pendingPickedDaubRef.current.size > 0) {
      const confirmedPicks: number[] = [];
      pendingPickedDaubRef.current.forEach((n) => {
        if (roomState.calledNumbers.includes(n)) {
          confirmedPicks.push(n);
          pendingPickedDaubRef.current.delete(n);
        }
      });
      if (confirmedPicks.length > 0) {
        soundEngine.playDaub();
        setDaubedNumbers((prev) => {
          const merged = new Set(prev);
          confirmedPicks.forEach((n) => merged.add(n));
          return Array.from(merged);
        });
      }
    }

    if (!autoDaub) return;
    const ticketNumSet = new Set(getTicketNumbers(myTicket));
    const calledOnTicket = roomState.calledNumbers.filter((n) => ticketNumSet.has(n));
    setDaubedNumbers((prev) => {
      const merged = new Set(prev);
      let changed = false;
      for (const n of calledOnTicket) {
        if (!merged.has(n)) {
          merged.add(n);
          changed = true;
        }
      }
      return changed ? Array.from(merged) : prev;
    });
  }, [autoDaub, roomState, myTicket]);

  // Sync local daub count to Host so player roster reflects live progress
  const lastSentDaubCountRef = useRef<number>(0);
  useEffect(() => {
    if (!roomState || !myPlayerId || roomState.phase === 'LOBBY') {
      lastSentDaubCountRef.current = 0;
      return;
    }
    if (daubedNumbers.length === lastSentDaubCountRef.current) return;
    lastSentDaubCountRef.current = daubedNumbers.length;

    if (isHostRef.current && stateRef.current) {
      const nextPlayers = stateRef.current.players.map((p) =>
        p.id === myPlayerId ? { ...p, daubCount: daubedNumbers.length } : p
      );
      broadcastState({ ...stateRef.current, players: nextPlayers });
    } else if (hostConnRef.current?.open) {
      const msg: ClientMessage = {
        type: 'UPDATE_DAUB_COUNT',
        daubCount: daubedNumbers.length,
      };
      hostConnRef.current.send(msg);
    }
  }, [daubedNumbers.length, myPlayerId, roomState, broadcastState]);

  // Host: Process authoritative actions
  const hostHandlePickOrDraw = useCallback(
    (num: number, actorPlayerId?: string) => {
      const cur = stateRef.current;
      if (!cur || cur.phase !== 'PLAYING') return;
      const cfg = MODE_CONFIGS[cur.mode];
      if (num < 1 || num > cfg.maxNumber || cur.calledNumbers.includes(num)) return;

      if (cur.mode === 'BINGO_25') {
        if (actorPlayerId && cur.activeTurnPlayerId !== actorPlayerId) return;
        const connectedPlayers = cur.players.filter((p) => p.connected);
        if (connectedPlayers.length === 0) return;

        const currentIdxInConnected = connectedPlayers.findIndex(
          (p) => p.id === cur.activeTurnPlayerId
        );
        const nextConnectedIdx =
          currentIdxInConnected >= 0
            ? (currentIdxInConnected + 1) % connectedPlayers.length
            : 0;
        const nextTurnPlayer = connectedPlayers[nextConnectedIdx];

        const nextState: PublicRoomState = {
          ...cur,
          calledNumbers: [...cur.calledNumbers, num],
          currentNumber: num,
          turnIndex: cur.turnIndex + 1,
          activeTurnPlayerId: nextTurnPlayer.id,
        };
        broadcastState(nextState);
      } else {
        const nextState: PublicRoomState = {
          ...cur,
          calledNumbers: [...cur.calledNumbers, num],
          currentNumber: num,
        };
        broadcastState(nextState);
      }
    },
    [broadcastState]
  );

  const hostHandleClaimWin = useCallback(
    (
      playerId: string,
      pattern: PatternId,
      daubedList: number[],
      replyConn?: DataConnection
    ) => {
      const cur = stateRef.current;
      if (!cur || cur.phase !== 'PLAYING') return;

      const player = cur.players.find((p) => p.id === playerId);
      const ticket = ticketsByPlayerIdRef.current.get(playerId);
      if (!player || !ticket) return;

      const sendReject = (reason: string) => {
        if (replyConn?.open) {
          replyConn.send({ type: 'WIN_REJECTED', reason } satisfies HostMessage);
        } else {
          pushToast(reason, 'error');
        }
      };

      const limit =
        cur.mode === 'HOUSIE_99'
          ? cur.housiePrizeLimits?.[pattern as HousiePatternId] ?? 0
          : 1;

      if (limit <= 0) {
        sendReject(`${PATTERN_LABELS[pattern]} is not enabled for this round.`);
        return;
      }

      const claimsForPattern = cur.winners.filter((w) => w.pattern === pattern);

      if (claimsForPattern.some((w) => w.playerId === playerId)) {
        sendReject(`You already claimed ${PATTERN_LABELS[pattern]} this round.`);
        return;
      }

      if (claimsForPattern.length >= limit) {
        sendReject(
          limit === 1
            ? `${PATTERN_LABELS[pattern]} has already been claimed this round.`
            : `All ${limit} ${PATTERN_LABELS[pattern]} prizes have already been claimed.`
        );
        return;
      }

      const valid = verifyWinClaim(
        cur.mode,
        ticket,
        pattern,
        cur.calledNumbers,
        daubedList
      );

      if (!valid) {
        sendReject(
          `Cannot claim yet: ${PATTERN_LABELS[pattern]} isn't finished with called numbers.`
        );
        return;
      }

      const claimIndex = claimsForPattern.length + 1;
      const patternLabel =
        limit > 1
          ? `${PATTERN_LABELS[pattern]} (#${claimIndex})`
          : PATTERN_LABELS[pattern];

      const record: WinnerRecord = {
        id: `${Date.now()}-${playerId}-${pattern}`,
        playerId,
        playerName: player.name,
        pattern,
        patternLabel,
        claimedAt: Date.now(),
        callCountAtWin: cur.calledNumbers.length,
      };

      const nextWinners = [...cur.winners, record];

      let shouldFinish = false;
      if (cur.mode === 'BINGO_25') {
        shouldFinish = pattern === 'FULL_HOUSE';
      } else {
        const limits = cur.housiePrizeLimits ?? DEFAULT_HOUSIE_PRIZE_LIMITS;
        const playerCount = Math.max(1, cur.players.length);
        const houseCap = Math.min(limits.FULL_HOUSE, playerCount);
        const fullHouseCount = nextWinners.filter(
          (w) => w.pattern === 'FULL_HOUSE'
        ).length;
        const allHousesClaimed = houseCap > 0 && fullHouseCount >= houseCap;

        const housieKeys: HousiePatternId[] = [
          'EARLY_FIVE',
          'TOP_LINE',
          'MIDDLE_LINE',
          'BOTTOM_LINE',
          'FULL_HOUSE',
        ];
        const allEnabledClaimed = housieKeys.every((key) => {
          const cap = Math.min(limits[key] ?? 0, playerCount);
          return nextWinners.filter((w) => w.pattern === key).length >= cap;
        });

        shouldFinish = allHousesClaimed || allEnabledClaimed;
      }

      const nextState: PublicRoomState = {
        ...cur,
        winners: nextWinners,
        phase: shouldFinish ? 'FINISHED' : cur.phase,
        autoDrawIntervalSec: shouldFinish ? 0 : cur.autoDrawIntervalSec,
      };
      broadcastState(nextState);
    },
    [broadcastState, pushToast]
  );

  const hostHandleShareTheme = useCallback(
    (senderId: string, rawTheme: SharedThemePayload['theme']) => {
      const cur = stateRef.current;
      if (!cur) return;
      const sender = cur.players.find((p) => p.id === senderId);
      if (!sender) return;

      const cleanTheme: SharedThemePayload['theme'] = {
        name: (rawTheme.name || 'Shared Theme').trim().slice(0, 20) || 'Shared Theme',
        isLight: Boolean(rawTheme.isLight),
        backgroundColor: isValidHexColor(rawTheme.backgroundColor)
          ? rawTheme.backgroundColor
          : DEFAULT_CUSTOM_THEME.backgroundColor,
        accentColor: isValidHexColor(rawTheme.accentColor)
          ? rawTheme.accentColor
          : DEFAULT_CUSTOM_THEME.accentColor,
        secondaryColor: isValidHexColor(rawTheme.secondaryColor)
          ? rawTheme.secondaryColor
          : DEFAULT_CUSTOM_THEME.secondaryColor,
        imageDataUrl:
          typeof rawTheme.imageDataUrl === 'string' &&
          rawTheme.imageDataUrl.startsWith('data:image/') &&
          rawTheme.imageDataUrl.length <= 600_000
            ? rawTheme.imageDataUrl
            : null,
      };

      const shared: SharedThemePayload = {
        id: `${senderId}-${Date.now()}`,
        senderId,
        senderName: sender.name,
        theme: cleanTheme,
        sharedAt: Date.now(),
      };

      setSharedRoomThemes((prev) => [
        shared,
        ...prev.filter((item) => item.senderId !== senderId),
      ].slice(0, 10));

      const msg: HostMessage = { type: 'THEME_SHARED', shared };
      clientConnsRef.current.forEach((conn) => {
        if (conn.open) {
          conn.send(msg);
        }
      });

      if (senderId !== cur.hostId) {
        pushToast(
          `${sender.name} shared theme "${cleanTheme.name}"! Open Themes menu to apply.`,
          'info'
        );
      }
    },
    [pushToast]
  );

  const setupHostConnectionListeners = useCallback(
    (conn: DataConnection) => {
      let boundPlayerId: string | null = null;

      conn.on('data', (raw) => {
        const msg = raw as ClientMessage;
        const cur = stateRef.current;
        if (!cur) return;

        if (msg.type === 'JOIN_REQUEST') {
          const cleanName = (msg.name || '').trim().slice(0, 24) || 'Player';
          const cfg = MODE_CONFIGS[cur.mode];

          // Reconnect check via clientToken
          const existingPlayerId = tokenToPlayerIdRef.current.get(msg.clientToken);
          const existingPlayer = existingPlayerId
            ? cur.players.find((p) => p.id === existingPlayerId)
            : undefined;

          if (existingPlayer) {
            boundPlayerId = existingPlayer.id;
            clientConnsRef.current.set(existingPlayer.id, conn);
            const nextPlayers = cur.players.map((p) =>
              p.id === existingPlayer.id ? { ...p, name: cleanName, connected: true } : p
            );
            const updatedState = { ...cur, players: nextPlayers };
            const existingTicket =
              ticketsByPlayerIdRef.current.get(existingPlayer.id) ??
              generateTicketForMode(cur.mode);
            ticketsByPlayerIdRef.current.set(existingPlayer.id, existingTicket);

            conn.send({
              type: 'JOIN_ACCEPTED',
              playerId: existingPlayer.id,
              state: updatedState,
              ticket: existingTicket,
            } satisfies HostMessage);
            broadcastState(updatedState);
            return;
          }

          // Private room access key check
          if (cur.privacy === 'PRIVATE') {
            if (!msg.accessKey) {
              conn.send({
                type: 'AUTH_REQUIRED',
                roomName: cur.roomName,
                mode: cur.mode,
              } satisfies HostMessage);
              return;
            }
            if (msg.accessKey.trim() !== secretKeyRef.current) {
              conn.send({
                type: 'JOIN_REJECTED',
                reason: 'Invalid 4-digit Access Key. Please try again.',
              } satisfies HostMessage);
              return;
            }
          }

          // Capacity enforcement
          if (cur.players.length >= cfg.maxPlayers) {
            conn.send({
              type: 'JOIN_REJECTED',
              reason: `Room is full (${cfg.maxPlayers}/${cfg.maxPlayers} players).`,
            } satisfies HostMessage);
            setTimeout(() => conn.close(), 300);
            return;
          }

          // Lobby lock check
          if (cur.phase !== 'LOBBY') {
            conn.send({
              type: 'JOIN_REJECTED',
              reason: 'This match has already started.',
            } satisfies HostMessage);
            setTimeout(() => conn.close(), 300);
            return;
          }

          const newPlayerId = `p-${Date.now().toString(36)}-${Math.random()
            .toString(36)
            .slice(2, 6)}`;
          boundPlayerId = newPlayerId;
          const ticket = generateTicketForMode(cur.mode);
          ticketsByPlayerIdRef.current.set(newPlayerId, ticket);
          tokenToPlayerIdRef.current.set(msg.clientToken, newPlayerId);
          clientConnsRef.current.set(newPlayerId, conn);

          const newPlayer: PlayerInfo = {
            id: newPlayerId,
            name: cleanName,
            isHost: false,
            joinedAt: Date.now(),
            connected: true,
            daubCount: 0,
          };

          const updatedState: PublicRoomState = {
            ...cur,
            players: [...cur.players, newPlayer],
          };

          conn.send({
            type: 'JOIN_ACCEPTED',
            playerId: newPlayerId,
            state: updatedState,
            ticket,
          } satisfies HostMessage);
          broadcastState(updatedState);
          pushToast(`${cleanName} joined the room`, 'info');
          return;
        }

        if (!boundPlayerId) return;

        if (msg.type === 'SHUFFLE_TICKET') {
          if (cur.phase !== 'LOBBY') return;
          if (!isTicketValidForMode(msg.ticket, cur.mode)) return;
          ticketsByPlayerIdRef.current.set(boundPlayerId, msg.ticket);
          conn.send({ type: 'TICKET_UPDATED', ticket: msg.ticket } satisfies HostMessage);
        } else if (msg.type === 'PICK_NUMBER') {
          hostHandlePickOrDraw(msg.number, boundPlayerId);
        } else if (msg.type === 'UPDATE_DAUB_COUNT') {
          const nextPlayers = cur.players.map((p) =>
            p.id === boundPlayerId ? { ...p, daubCount: msg.daubCount } : p
          );
          broadcastState({ ...cur, players: nextPlayers });
        } else if (msg.type === 'CLAIM_WIN') {
          hostHandleClaimWin(boundPlayerId, msg.pattern, msg.daubedNumbers, conn);
        } else if (msg.type === 'SHARE_THEME') {
          hostHandleShareTheme(boundPlayerId, msg.theme);
        }
      });

      const handleDisconnect = () => {
        if (!boundPlayerId || !stateRef.current) return;
        const cur = stateRef.current;
        clientConnsRef.current.delete(boundPlayerId);

        if (cur.phase === 'LOBBY') {
          const leaving = cur.players.find((p) => p.id === boundPlayerId);
          ticketsByPlayerIdRef.current.delete(boundPlayerId);
          const nextPlayers = cur.players.filter((p) => p.id !== boundPlayerId);
          broadcastState({ ...cur, players: nextPlayers });
          if (leaving) pushToast(`${leaving.name} left the lobby`, 'info');
        } else {
          const nextPlayers = cur.players.map((p) =>
            p.id === boundPlayerId ? { ...p, connected: false } : p
          );
          let nextTurnId = cur.activeTurnPlayerId;
          let nextTurnIdx = cur.turnIndex;
          if (cur.mode === 'BINGO_25' && cur.activeTurnPlayerId === boundPlayerId) {
            const connected = nextPlayers.filter((p) => p.connected);
            if (connected.length > 0) {
              nextTurnIdx = cur.turnIndex + 1;
              nextTurnId = connected[nextTurnIdx % connected.length].id;
            }
          }
          broadcastState({
            ...cur,
            players: nextPlayers,
            activeTurnPlayerId: nextTurnId,
            turnIndex: nextTurnIdx,
          });
        }
      };

      conn.on('close', handleDisconnect);
      conn.on('error', handleDisconnect);
    },
    [
      broadcastState,
      hostHandleClaimWin,
      hostHandlePickOrDraw,
      hostHandleShareTheme,
      pushToast,
    ]
  );

  // Create a Room (Host)
  const createRoom = useCallback(
    (params: {
      displayName: string;
      roomName: string;
      mode: GameMode;
      privacy: RoomPrivacy;
      housiePrizeLimits?: HousiePrizeLimits;
    }) => {
      destroyPeer();
      setErrorMessage(null);
      setConnectionPhase('CREATING_ROOM');
      isHostRef.current = true;

      const cleanHostName = params.displayName.trim().slice(0, 24) || 'Host';
      const cleanRoomName =
        params.roomName.trim().slice(0, 36) || `${cleanHostName}'s Room`;
      const accessKey = params.privacy === 'PRIVATE' ? generateAccessKey() : null;
      secretKeyRef.current = accessKey;
      setHostAccessKey(accessKey);

      const clamp = (val: number, min: number, max: number) =>
        Math.max(min, Math.min(max, Math.round(val)));
      const rawLimits = params.housiePrizeLimits ?? DEFAULT_HOUSIE_PRIZE_LIMITS;
      const sanitizedLimits: HousiePrizeLimits = {
        FULL_HOUSE: clamp(rawLimits.FULL_HOUSE, 1, 5),
        EARLY_FIVE: clamp(rawLimits.EARLY_FIVE, 0, 5),
        TOP_LINE: clamp(rawLimits.TOP_LINE, 0, 5),
        MIDDLE_LINE: clamp(rawLimits.MIDDLE_LINE, 0, 5),
        BOTTOM_LINE: clamp(rawLimits.BOTTOM_LINE, 0, 5),
      };

      const attemptPeerInit = (attemptsLeft: number) => {
        const roomId = generateRoomId();
        const peer = new Peer(toPeerId(roomId), PEER_CONFIG);
        peerRef.current = peer;

        peer.on('open', () => {
          const hostPlayerId = 'host-1';
          const initialTicket = generateTicketForMode(params.mode);
          ticketsByPlayerIdRef.current.set(hostPlayerId, initialTicket);

          const initialState: PublicRoomState = {
            roomId,
            roomName: cleanRoomName,
            mode: params.mode,
            privacy: params.privacy,
            phase: 'LOBBY',
            hostId: hostPlayerId,
            players: [
              {
                id: hostPlayerId,
                name: cleanHostName,
                isHost: true,
                joinedAt: Date.now(),
                connected: true,
                daubCount: 0,
              },
            ],
            calledNumbers: [],
            currentNumber: null,
            activeTurnPlayerId: null,
            turnIndex: 0,
            winners: [],
            roundNumber: 1,
            autoDrawIntervalSec: 0,
            housiePrizeLimits: sanitizedLimits,
          };

          stateRef.current = initialState;
          setMyPlayerId(hostPlayerId);
          setMyTicket(initialTicket);
          setDaubedNumbers([]);
          setRoomState(initialState);
          setConnectionPhase('IN_ROOM');
        });

        peer.on('connection', (conn) => {
          setupHostConnectionListeners(conn);
        });

        peer.on('error', (err) => {
          if (err.type === 'unavailable-id' && attemptsLeft > 0) {
            peer.destroy();
            attemptPeerInit(attemptsLeft - 1);
            return;
          }
          setErrorMessage(
            err.message || 'Could not create the room. Please check your connection and try again.'
          );
          setConnectionPhase('IDLE');
        });
      };

      attemptPeerInit(4);
    },
    [destroyPeer, setupHostConnectionListeners]
  );

  // Join a Room (Client)
  const joinRoom = useCallback(
    (params: { displayName: string; roomId: string; accessKey?: string }) => {
      const cleanRoomId = params.roomId.trim().toUpperCase();
      if (cleanRoomId.length !== 6) {
        setErrorMessage('Please enter a valid 6-character Room ID.');
        return;
      }

      const cleanName = params.displayName.trim().slice(0, 24) || 'Player';
      setErrorMessage(null);

      // If we already have an open connection waiting for an Access Key, reuse it!
      if (
        connectionPhase === 'NEEDS_ACCESS_KEY' &&
        hostConnRef.current?.open &&
        pendingAuthInfo?.roomId === cleanRoomId
      ) {
        setConnectionPhase('CONNECTING');
        hostConnRef.current.send({
          type: 'JOIN_REQUEST',
          name: cleanName,
          accessKey: params.accessKey?.trim(),
          clientToken: clientTokenRef.current,
        } satisfies ClientMessage);
        return;
      }

      destroyPeer();
      isHostRef.current = false;
      setConnectionPhase('CONNECTING');

      const peer = new Peer(PEER_CONFIG);
      peerRef.current = peer;

      const timeoutTimer = setTimeout(() => {
        if (stateRef.current === null && peerRef.current === peer) {
          setErrorMessage(
            `Could not reach room ${cleanRoomId}. Verify the Room ID and that the Host is online.`
          );
          setConnectionPhase('IDLE');
          destroyPeer();
        }
      }, 12000);

      peer.on('open', () => {
        const conn = peer.connect(toPeerId(cleanRoomId), { reliable: true });
        hostConnRef.current = conn;

        conn.on('open', () => {
          conn.send({
            type: 'JOIN_REQUEST',
            name: cleanName,
            accessKey: params.accessKey?.trim() || undefined,
            clientToken: clientTokenRef.current,
          } satisfies ClientMessage);
        });

        conn.on('data', (raw) => {
          const msg = raw as HostMessage;

          if (msg.type === 'AUTH_REQUIRED') {
            clearTimeout(timeoutTimer);
            setPendingAuthInfo({
              roomId: cleanRoomId,
              roomName: msg.roomName,
              mode: msg.mode,
            });
            setConnectionPhase('NEEDS_ACCESS_KEY');
            return;
          }

          if (msg.type === 'JOIN_REJECTED') {
            clearTimeout(timeoutTimer);
            setErrorMessage(msg.reason);
            if (msg.reason.toLowerCase().includes('access key')) {
              setConnectionPhase('NEEDS_ACCESS_KEY');
            } else {
              setConnectionPhase('IDLE');
              destroyPeer();
            }
            return;
          }

          if (msg.type === 'JOIN_ACCEPTED') {
            clearTimeout(timeoutTimer);
            stateRef.current = msg.state;
            setMyPlayerId(msg.playerId);
            setMyTicket(msg.ticket);
            setDaubedNumbers([]);
            setRoomState(msg.state);
            setPendingAuthInfo(null);
            setErrorMessage(null);
            setConnectionPhase('IN_ROOM');
            return;
          }

          if (msg.type === 'STATE_SYNC') {
            stateRef.current = msg.state;
            setRoomState(msg.state);
            return;
          }

          if (msg.type === 'TICKET_UPDATED') {
            setMyTicket(msg.ticket);
            return;
          }

          if (msg.type === 'NEW_ROUND_TICKET') {
            setMyTicket(msg.ticket);
            setDaubedNumbers([]);
            return;
          }

          if (msg.type === 'WIN_REJECTED') {
            soundEngine.playError();
            pushToast(msg.reason, 'error');
            return;
          }

          if (msg.type === 'THEME_SHARED') {
            setSharedRoomThemes((prev) => [
              msg.shared,
              ...prev.filter((item) => item.senderId !== msg.shared.senderId),
            ].slice(0, 10));
            if (msg.shared.senderId !== myPlayerId) {
              pushToast(
                `${msg.shared.senderName} shared theme "${msg.shared.theme.name}"! Open Themes menu to apply.`,
                'info'
              );
            }
            return;
          }

          if (msg.type === 'TOAST') {
            pushToast(msg.message, msg.variant || 'info');
          }
        });

        conn.on('close', () => {
          clearTimeout(timeoutTimer);
          if (stateRef.current !== null) {
            pushToast('Host disconnected from the room.', 'error');
            leaveRoom();
          }
        });

        conn.on('error', () => {
          clearTimeout(timeoutTimer);
          setErrorMessage('Connection to the Host was interrupted.');
          setConnectionPhase('IDLE');
        });
      });

      peer.on('error', (err) => {
        clearTimeout(timeoutTimer);
        if (err.type === 'peer-unavailable') {
          setErrorMessage(`Room "${cleanRoomId}" was not found or Host is offline.`);
        } else {
          setErrorMessage(err.message || 'Could not connect to the room.');
        }
        setConnectionPhase('IDLE');
      });
    },
    [connectionPhase, destroyPeer, leaveRoom, pendingAuthInfo, pushToast]
  );

  // Actions available in Room
  const shuffleTicket = useCallback(() => {
    const cur = stateRef.current;
    if (!cur || cur.phase !== 'LOBBY' || !myPlayerId) return;
    const fresh = generateTicketForMode(cur.mode);
    soundEngine.playDaub();

    if (isHostRef.current) {
      ticketsByPlayerIdRef.current.set(myPlayerId, fresh);
      setMyTicket(fresh);
    } else if (hostConnRef.current?.open) {
      setMyTicket(fresh);
      hostConnRef.current.send({
        type: 'SHUFFLE_TICKET',
        ticket: fresh,
      } satisfies ClientMessage);
    }
  }, [myPlayerId]);

  const updateHousiePrizeLimits = useCallback(
    (limits: HousiePrizeLimits) => {
      const cur = stateRef.current;
      if (
        !isHostRef.current ||
        !cur ||
        cur.phase !== 'LOBBY' ||
        cur.mode !== 'HOUSIE_99'
      ) {
        return;
      }
      const clamp = (val: number, min: number, max: number) =>
        Math.max(min, Math.min(max, Math.round(val)));

      const sanitized: HousiePrizeLimits = {
        FULL_HOUSE: clamp(limits.FULL_HOUSE, 1, 5),
        EARLY_FIVE: clamp(limits.EARLY_FIVE, 0, 5),
        TOP_LINE: clamp(limits.TOP_LINE, 0, 5),
        MIDDLE_LINE: clamp(limits.MIDDLE_LINE, 0, 5),
        BOTTOM_LINE: clamp(limits.BOTTOM_LINE, 0, 5),
      };

      broadcastState({
        ...cur,
        housiePrizeLimits: sanitized,
      });
    },
    [broadcastState]
  );

  const startGame = useCallback(() => {
    const cur = stateRef.current;
    if (!isHostRef.current || !cur || cur.phase !== 'LOBBY') return;
    const cfg = MODE_CONFIGS[cur.mode];
    const connected = cur.players.filter((p) => p.connected);
    if (connected.length < cfg.minPlayers) return;

    const nextState: PublicRoomState = {
      ...cur,
      phase: 'PLAYING',
      calledNumbers: [],
      currentNumber: null,
      winners: [],
      turnIndex: 0,
      activeTurnPlayerId: cur.mode === 'BINGO_25' ? connected[0].id : null,
      players: cur.players.map((p) => ({ ...p, daubCount: 0 })),
    };
    setDaubedNumbers([]);
    broadcastState(nextState);
  }, [broadcastState]);

  const pickBingoNumber = useCallback(
    (num: number) => {
      const cur = stateRef.current;
      if (!cur || cur.phase !== 'PLAYING' || cur.mode !== 'BINGO_25') return;
      if (cur.activeTurnPlayerId !== myPlayerId) return;
      if (cur.calledNumbers.includes(num)) return;

      pendingPickedDaubRef.current.add(num);

      if (isHostRef.current) {
        hostHandlePickOrDraw(num, myPlayerId ?? undefined);
      } else if (hostConnRef.current?.open) {
        hostConnRef.current.send({
          type: 'PICK_NUMBER',
          number: num,
        } satisfies ClientMessage);
      }
    },
    [hostHandlePickOrDraw, myPlayerId]
  );

  const drawHousieNumber = useCallback(() => {
    const cur = stateRef.current;
    if (!isHostRef.current || !cur || cur.phase !== 'PLAYING' || cur.mode !== 'HOUSIE_99') {
      return;
    }
    const nextNum = drawCryptoRandomNumber(cur.calledNumbers, 99);
    if (nextNum === null) {
      pushToast('All 99 numbers have been drawn!', 'info');
      return;
    }
    hostHandlePickOrDraw(nextNum);
  }, [hostHandlePickOrDraw, pushToast]);

  const setAutoDrawInterval = useCallback(
    (seconds: number) => {
      const cur = stateRef.current;
      if (!isHostRef.current || !cur || cur.mode !== 'HOUSIE_99') return;
      broadcastState({ ...cur, autoDrawIntervalSec: seconds });
    },
    [broadcastState]
  );

  // Host Auto-Draw interval runner for Housie 99
  useEffect(() => {
    if (
      !isHostRef.current ||
      !roomState ||
      roomState.mode !== 'HOUSIE_99' ||
      roomState.phase !== 'PLAYING' ||
      roomState.autoDrawIntervalSec <= 0 ||
      roomState.calledNumbers.length >= 99
    ) {
      return;
    }

    const timer = setInterval(() => {
      drawHousieNumber();
    }, roomState.autoDrawIntervalSec * 1000);

    return () => clearInterval(timer);
  }, [
    roomState?.mode,
    roomState?.phase,
    roomState?.autoDrawIntervalSec,
    roomState?.calledNumbers.length,
    drawHousieNumber,
  ]);

  const toggleDaubNumber = useCallback(
    (num: number): boolean => {
      const cur = stateRef.current;
      if (!cur || cur.phase === 'LOBBY') {
        pushToast('Wait for the Host to start the game before marking numbers.', 'info');
        return false;
      }
      if (!cur.calledNumbers.includes(num)) {
        soundEngine.playError();
        if (cur.mode === 'BINGO_25' && cur.activeTurnPlayerId !== myPlayerId) {
          const activeName =
            cur.players.find((p) => p.id === cur.activeTurnPlayerId)?.name ||
            'another player';
          pushToast(
            `${num} isn't called yet — wait for ${activeName}'s turn.`,
            'error'
          );
        } else {
          pushToast(`Number ${num} hasn't been called yet.`, 'error');
        }
        return false;
      }

      soundEngine.playDaub();
      setDaubedNumbers((prev) =>
        prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
      );
      return true;
    },
    [pushToast]
  );

  const claimWin = useCallback(
    (pattern: PatternId) => {
      const cur = stateRef.current;
      if (!cur || cur.phase !== 'PLAYING' || !myPlayerId) return;

      if (isHostRef.current) {
        hostHandleClaimWin(myPlayerId, pattern, daubedNumbers);
      } else if (hostConnRef.current?.open) {
        hostConnRef.current.send({
          type: 'CLAIM_WIN',
          pattern,
          daubedNumbers,
        } satisfies ClientMessage);
      }
    },
    [daubedNumbers, hostHandleClaimWin, myPlayerId]
  );

  const playAgain = useCallback(() => {
    const cur = stateRef.current;
    if (!isHostRef.current || !cur) return;

    const updatedPlayers = cur.players.map((p) => {
      const freshTicket = generateTicketForMode(cur.mode);
      ticketsByPlayerIdRef.current.set(p.id, freshTicket);
      if (p.id === cur.hostId) {
        setMyTicket(freshTicket);
      } else {
        const conn = clientConnsRef.current.get(p.id);
        if (conn?.open) {
          conn.send({
            type: 'NEW_ROUND_TICKET',
            ticket: freshTicket,
          } satisfies HostMessage);
        }
      }
      return { ...p, daubCount: 0 };
    });

    setDaubedNumbers([]);
    setLatestWinnerBanner(null);

    broadcastState({
      ...cur,
      phase: 'LOBBY',
      calledNumbers: [],
      currentNumber: null,
      activeTurnPlayerId: null,
      turnIndex: 0,
      winners: [],
      roundNumber: cur.roundNumber + 1,
      autoDrawIntervalSec: 0,
      players: updatedPlayers,
    });
  }, [broadcastState]);

  const finishRoundEarly = useCallback(() => {
    const cur = stateRef.current;
    if (!isHostRef.current || !cur) return;
    broadcastState({
      ...cur,
      phase: 'FINISHED',
      autoDrawIntervalSec: 0,
    });
  }, [broadcastState]);

  const shareThemeToRoom = useCallback(
    (themeCfg: CustomThemeConfig) => {
      const cur = stateRef.current;
      if (!cur || !myPlayerId) return;

      const payload: SharedThemePayload['theme'] = {
        name: themeCfg.name,
        isLight: themeCfg.isLight,
        backgroundColor: themeCfg.backgroundColor,
        accentColor: themeCfg.accentColor,
        secondaryColor: themeCfg.secondaryColor,
        imageDataUrl: themeCfg.imageDataUrl,
      };

      if (isHostRef.current) {
        hostHandleShareTheme(myPlayerId, payload);
        pushToast(`Shared "${themeCfg.name}" with the room!`, 'success');
      } else if (hostConnRef.current?.open) {
        hostConnRef.current.send({
          type: 'SHARE_THEME',
          theme: payload,
        } satisfies ClientMessage);
        pushToast(`Shared "${themeCfg.name}" with the room!`, 'success');
      }
    },
    [hostHandleShareTheme, myPlayerId, pushToast]
  );

  const isHost = useMemo(
    () => Boolean(roomState && myPlayerId && roomState.hostId === myPlayerId),
    [roomState, myPlayerId]
  );

  return {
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
    dismissWinnerBanner: () => setLatestWinnerBanner(null),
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
  };
}
