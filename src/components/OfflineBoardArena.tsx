import { useCallback, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CoinIconPackId,
  DEFAULT_HOUSIE_PRIZE_LIMITS,
  PlayerInfo,
  PublicRoomState,
  SnakesLaddersDifficulty,
  WinnerRecord,
} from '../types/game';
import { AppThemeId, CustomThemeConfig } from '../types/theme';
import {
  CANDY_LAND_LANDMARKS,
  CANDY_LAND_LICORICE_TILES,
  CANDY_LAND_SHORTCUTS,
  CANDY_LAND_TOTAL_TILES,
  LUDO_SAFE_TRACK_INDICES,
  SNAKES_LADDERS_CONFIGS,
  createInitialCandyLandState,
  createInitialLudoState,
  createInitialSnakesLaddersState,
  drawRandomCandyCard,
  findNextCandyColorTile,
  getLudoGlobalTrackIndex,
  getValidLudoTokenIndices,
} from '../utils/boardGames';
import { cryptoRandomInt } from '../utils/tickets';
import { soundEngine } from '../utils/sound';
import { BoardGameArena } from './BoardGameArena';
import { WinnerModal } from './WinnerModal';

export type OfflineBoardMode = 'SNAKES_LADDERS' | 'LUDO' | 'CANDY_LAND';

interface OfflineBoardArenaProps {
  mode: OfflineBoardMode;
  playerNames: string[];
  playerCoinPacks?: CoinIconPackId[];
  snakesLaddersDifficulty?: SnakesLaddersDifficulty;
  theme: AppThemeId;
  customTheme: CustomThemeConfig | null;
  bottomDockVisible?: boolean;
}

function buildOfflineRoomState(
  mode: OfflineBoardMode,
  playerNames: string[],
  playerCoinPacks: CoinIconPackId[] = [],
  snakesLaddersDifficulty: SnakesLaddersDifficulty = 'EASY',
  roundNumber = 1
): PublicRoomState {
  const players: PlayerInfo[] = playerNames.map((raw, idx) => ({
    id: `offline-${idx + 1}`,
    name: raw.trim().slice(0, 20) || `Player ${idx + 1}`,
    isHost: idx === 0,
    joinedAt: Date.now() + idx,
    connected: true,
    daubCount: 0,
    coinPack: playerCoinPacks[idx] ?? 'ROYALTY',
  }));

  return {
    roomId: 'LOCAL',
    roomGuid: '',
    roomName: 'Pass & Play (Offline)',
    mode,
    privacy: 'PUBLIC',
    phase: 'PLAYING',
    hostId: players[0].id,
    players,
    calledNumbers: [],
    currentNumber: null,
    activeTurnPlayerId: players[0].id,
    turnIndex: 0,
    winners: [],
    roundNumber,
    autoDrawIntervalSec: 0,
    housiePrizeLimits: { ...DEFAULT_HOUSIE_PRIZE_LIMITS },
    snakesLaddersDifficulty,
    snakesLaddersState:
      mode === 'SNAKES_LADDERS'
        ? createInitialSnakesLaddersState(players, snakesLaddersDifficulty)
        : null,
    ludoState: mode === 'LUDO' ? createInitialLudoState(players) : null,
    candyLandState:
      mode === 'CANDY_LAND' ? createInitialCandyLandState(players) : null,
  };
}

export function OfflineBoardArena({
  mode,
  playerNames,
  playerCoinPacks = [],
  snakesLaddersDifficulty = 'EASY',
  theme,
  customTheme,
  bottomDockVisible = false,
}: OfflineBoardArenaProps) {
  const [roomState, setRoomState] = useState<PublicRoomState>(() =>
    buildOfflineRoomState(
      mode,
      playerNames,
      playerCoinPacks,
      snakesLaddersDifficulty,
      1
    )
  );
  const [winnerBanner, setWinnerBanner] = useState<WinnerRecord | null>(null);

  const fireCelebration = useCallback(() => {
    soundEngine.playWin();
    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.62 },
        colors: ['#10B981', '#F59E0B', '#FB7185', '#38BDF8', '#F8FAFC'],
      });
    } catch {}
  }, []);

  const getNextPlayerId = (players: PlayerInfo[], currentId: string | null) => {
    const idx = players.findIndex((p) => p.id === currentId);
    return idx >= 0 ? players[(idx + 1) % players.length].id : players[0].id;
  };

  const handleRollDice = useCallback(() => {
    setRoomState((cur) => {
      if (cur.phase !== 'PLAYING' || !cur.activeTurnPlayerId) return cur;
      const actorId = cur.activeTurnPlayerId;
      const actor = cur.players.find((p) => p.id === actorId);
      if (!actor) return cur;

      const dice = cryptoRandomInt(1, 6);

      if (cur.mode === 'SNAKES_LADDERS' && cur.snakesLaddersState) {
        const sl = cur.snakesLaddersState;
        const diffCfg =
          SNAKES_LADDERS_CONFIGS[sl.difficulty ?? 'EASY'] ??
          SNAKES_LADDERS_CONFIGS.EASY;
        const maxTile = sl.maxTile || diffCfg.maxTile;
        const currentPos = sl.positions[actorId] ?? 0;

        if (dice === 6 && sl.consecutiveSixes >= 2) {
          soundEngine.playDiceRoll();
          return {
            ...cur,
            turnIndex: cur.turnIndex + 1,
            activeTurnPlayerId: getNextPlayerId(cur.players, actorId),
            snakesLaddersState: {
              ...sl,
              lastDice: 6,
              lastActorId: actorId,
              lastEventKind: 'BOUNCE',
              lastEventText: `${actor.name} rolled a 3rd 6 in a row — turn passed!`,
              consecutiveSixes: 0,
            },
          };
        }

        const candidatePos = currentPos + dice;
        if (candidatePos > maxTile) {
          soundEngine.playDiceRoll();
          return {
            ...cur,
            turnIndex: cur.turnIndex + 1,
            activeTurnPlayerId: getNextPlayerId(cur.players, actorId),
            snakesLaddersState: {
              ...sl,
              lastDice: dice,
              lastActorId: actorId,
              lastEventKind: 'BOUNCE',
              lastEventText: `${actor.name} rolled ${dice} — needs exact ${maxTile - currentPos} to finish.`,
              consecutiveSixes: 0,
            },
          };
        }

        const ladder = diffCfg.ladders.find((l) => l.from === candidatePos);
        const snake = diffCfg.snakes.find((s) => s.from === candidatePos);

        let finalPos = candidatePos;
        let eventKind: NonNullable<PublicRoomState['snakesLaddersState']>['lastEventKind'] = 'ROLL';
        let eventText = `${actor.name} rolled ${dice} → Tile ${candidatePos}${dice === 6 && candidatePos < maxTile ? ' (Bonus roll!)' : ''}`;

        soundEngine.playDiceRoll();
        if (ladder) {
          finalPos = ladder.to;
          eventKind = 'LADDER';
          eventText = `${actor.name} rolled ${dice} → climbed ladder ${candidatePos} to ${finalPos}!${finalPos < maxTile ? ' (Extra turn!)' : ''}`;
          setTimeout(() => soundEngine.playLadderClimb(), 180);
        } else if (snake) {
          finalPos = snake.to;
          eventKind = 'SNAKE';
          eventText = `${actor.name} rolled ${dice} → slid down snake ${candidatePos} to ${finalPos}!`;
          setTimeout(() => soundEngine.playSnakeSlide(), 180);
        } else if (candidatePos === maxTile) {
          eventKind = 'WIN';
          eventText = `${actor.name} rolled ${dice} and reached Tile ${maxTile}!`;
        }

        const nextPositions = { ...sl.positions, [actorId]: finalPos };
        const nextPlayers = cur.players.map((p) =>
          p.id === actorId ? { ...p, daubCount: finalPos } : p
        );

        if (finalPos === maxTile) {
          const record: WinnerRecord = {
            id: `${Date.now()}-${actorId}-SL`,
            playerId: actorId,
            playerName: actor.name,
            pattern: 'SNAKES_LADDERS_WIN',
            patternLabel: `Reached Tile ${maxTile}`,
            claimedAt: Date.now(),
            callCountAtWin: cur.turnIndex + 1,
          };
          setTimeout(() => {
            setWinnerBanner(record);
            fireCelebration();
          }, 120);
          return {
            ...cur,
            phase: 'FINISHED',
            turnIndex: cur.turnIndex + 1,
            activeTurnPlayerId: null,
            players: nextPlayers,
            winners: [...cur.winners, record],
            snakesLaddersState: {
              ...sl,
              positions: nextPositions,
              lastDice: dice,
              lastActorId: actorId,
              lastEventKind: 'WIN',
              lastEventText: eventText,
              consecutiveSixes: 0,
            },
          };
        }

        const bonusRoll = dice === 6 || Boolean(ladder);
        return {
          ...cur,
          turnIndex: cur.turnIndex + 1,
          activeTurnPlayerId: bonusRoll
            ? actorId
            : getNextPlayerId(cur.players, actorId),
          players: nextPlayers,
          snakesLaddersState: {
            ...sl,
            positions: nextPositions,
            lastDice: dice,
            lastActorId: actorId,
            lastEventKind: eventKind,
            lastEventText: eventText,
            consecutiveSixes: dice === 6 ? sl.consecutiveSixes + 1 : 0,
          },
        };
      }

      if (cur.mode === 'LUDO' && cur.ludoState) {
        const ludo = cur.ludoState;
        if (ludo.pendingRoll !== null) return cur;

        soundEngine.playDiceRoll();

        if (dice === 6 && ludo.consecutiveSixes >= 2) {
          return {
            ...cur,
            turnIndex: cur.turnIndex + 1,
            activeTurnPlayerId: getNextPlayerId(cur.players, actorId),
            ludoState: {
              ...ludo,
              lastDice: 6,
              pendingRoll: null,
              consecutiveSixes: 0,
              lastActorId: actorId,
              lastEventKind: 'PASS',
              lastEventText: `${actor.name} rolled three 6s in a row — turn passed!`,
            },
          };
        }

        const myTokens = ludo.tokens[actorId] ?? [-1, -1, -1, -1];
        const validMoves = getValidLudoTokenIndices(myTokens, dice);

        if (validMoves.length === 0) {
          return {
            ...cur,
            turnIndex: cur.turnIndex + 1,
            activeTurnPlayerId: getNextPlayerId(cur.players, actorId),
            ludoState: {
              ...ludo,
              lastDice: dice,
              pendingRoll: null,
              consecutiveSixes: 0,
              lastActorId: actorId,
              lastEventKind: 'PASS',
              lastEventText: `${actor.name} rolled ${dice} — no valid moves, turn passed.`,
            },
          };
        }

        return {
          ...cur,
          turnIndex: cur.turnIndex + 1,
          ludoState: {
            ...ludo,
            lastDice: dice,
            pendingRoll: dice,
            consecutiveSixes: dice === 6 ? ludo.consecutiveSixes + 1 : 0,
            lastActorId: actorId,
            lastEventKind: 'ROLL',
            lastEventText: `${actor.name} rolled ${dice} — tap a highlighted token to move!`,
          },
        };
      }

      return cur;
    });
  }, [fireCelebration]);

  const handleMoveLudoToken = useCallback(
    (tokenIndex: number) => {
      setRoomState((cur) => {
        if (
          cur.phase !== 'PLAYING' ||
          cur.mode !== 'LUDO' ||
          !cur.activeTurnPlayerId ||
          !cur.ludoState ||
          cur.ludoState.pendingRoll === null
        ) {
          return cur;
        }
        const actorId = cur.activeTurnPlayerId;
        const actor = cur.players.find((p) => p.id === actorId);
        if (!actor) return cur;

        const ludo = cur.ludoState;
        const roll = ludo.pendingRoll;
        if (roll === null) return cur;
        const myTokens = ludo.tokens[actorId] ?? [-1, -1, -1, -1];
        if (!getValidLudoTokenIndices(myTokens, roll).includes(tokenIndex)) {
          return cur;
        }

        const oldPos = myTokens[tokenIndex];
        const newPos = oldPos === -1 ? 0 : oldPos + roll;

        const nextTokensMap: Record<string, [number, number, number, number]> = {
          ...ludo.tokens,
        };
        const nextMyTokens: [number, number, number, number] = [...myTokens] as [
          number,
          number,
          number,
          number,
        ];
        nextMyTokens[tokenIndex] = newPos;
        nextTokensMap[actorId] = nextMyTokens;

        const capturedNames: string[] = [];
        if (newPos >= 0 && newPos <= 50) {
          const mySeat = ludo.seatByPlayerId[actorId] ?? 0;
          const myGlobalIdx = getLudoGlobalTrackIndex(mySeat, newPos);
          if (myGlobalIdx !== null && !LUDO_SAFE_TRACK_INDICES.has(myGlobalIdx)) {
            for (const other of cur.players) {
              if (other.id === actorId) continue;
              const otherSeat = ludo.seatByPlayerId[other.id] ?? 0;
              const otherTokens = nextTokensMap[other.id] ?? [-1, -1, -1, -1];
              let changed = false;
              const updatedOther: [number, number, number, number] = [
                ...otherTokens,
              ] as [number, number, number, number];
              for (let t = 0; t < 4; t++) {
                const op = updatedOther[t];
                if (
                  op >= 0 &&
                  op <= 50 &&
                  getLudoGlobalTrackIndex(otherSeat, op) === myGlobalIdx
                ) {
                  updatedOther[t] = -1;
                  changed = true;
                  capturedNames.push(other.name);
                }
              }
              if (changed) {
                nextTokensMap[other.id] = updatedOther;
              }
            }
          }
        }

        const captured = capturedNames.length > 0;
        const reachedHome = newPos === 56;
        const allHome = nextMyTokens.every((p) => p === 56);

        if (captured) {
          soundEngine.playCapture();
        } else if (reachedHome) {
          soundEngine.playLadderClimb();
        } else {
          soundEngine.playDaub();
        }

        const nextPlayers = cur.players.map((p) => ({
          ...p,
          daubCount: (nextTokensMap[p.id] ?? [-1, -1, -1, -1]).filter(
            (pos) => pos === 56
          ).length,
        }));

        let eventKind: NonNullable<PublicRoomState['ludoState']>['lastEventKind'] = 'MOVE';
        let eventText = `${actor.name} moved Token #${tokenIndex + 1} by ${roll}${roll === 6 ? ' (Bonus roll!)' : ''}`;

        if (allHome) {
          eventKind = 'WIN';
          eventText = `${actor.name} brought all 4 tokens Home and won!`;
        } else if (captured) {
          eventKind = 'CAPTURE';
          eventText = `${actor.name} captured ${capturedNames[0]}'s token! (Bonus roll!)`;
        } else if (reachedHome) {
          eventKind = 'HOME';
          eventText = `${actor.name}'s Token #${tokenIndex + 1} reached Home! (Bonus roll!)`;
        } else if (oldPos === -1) {
          eventKind = 'DEPLOY';
          eventText = `${actor.name} launched Token #${tokenIndex + 1} onto the board${roll === 6 ? ' (Bonus roll!)' : ''}`;
        }

        if (allHome) {
          const record: WinnerRecord = {
            id: `${Date.now()}-${actorId}-LUDO`,
            playerId: actorId,
            playerName: actor.name,
            pattern: 'LUDO_WIN',
            patternLabel: 'All 4 Tokens Home',
            claimedAt: Date.now(),
            callCountAtWin: cur.turnIndex + 1,
          };
          setTimeout(() => {
            setWinnerBanner(record);
            fireCelebration();
          }, 120);
          return {
            ...cur,
            phase: 'FINISHED',
            turnIndex: cur.turnIndex + 1,
            activeTurnPlayerId: null,
            players: nextPlayers,
            winners: [...cur.winners, record],
            ludoState: {
              ...ludo,
              tokens: nextTokensMap,
              pendingRoll: null,
              consecutiveSixes: 0,
              lastActorId: actorId,
              lastEventKind: 'WIN',
              lastEventText: eventText,
            },
          };
        }

        const bonusRoll = roll === 6 || captured || reachedHome;
        return {
          ...cur,
          turnIndex: cur.turnIndex + 1,
          activeTurnPlayerId: bonusRoll
            ? actorId
            : getNextPlayerId(cur.players, actorId),
          players: nextPlayers,
          ludoState: {
            ...ludo,
            tokens: nextTokensMap,
            pendingRoll: null,
            consecutiveSixes: roll === 6 ? ludo.consecutiveSixes : 0,
            lastActorId: actorId,
            lastEventKind: eventKind,
            lastEventText: eventText,
          },
        };
      });
    },
    [fireCelebration]
  );

  const handleDrawCandyCard = useCallback(() => {
    setRoomState((cur) => {
      if (
        cur.phase !== 'PLAYING' ||
        cur.mode !== 'CANDY_LAND' ||
        !cur.activeTurnPlayerId ||
        !cur.candyLandState
      ) {
        return cur;
      }
      const actorId = cur.activeTurnPlayerId;
      const actor = cur.players.find((p) => p.id === actorId);
      if (!actor) return cur;

      const cl = cur.candyLandState;
      const currentPos = cl.positions[actorId] ?? 0;
      const card = drawRandomCandyCard();

      let targetPos = currentPos;
      let eventKind: NonNullable<PublicRoomState['candyLandState']>['lastEventKind'] = 'MOVE';
      let eventText = '';

      if (card.kind === 'SPECIAL' && card.landmark) {
        const lm = CANDY_LAND_LANDMARKS.find((l) => l.id === card.landmark)!;
        targetPos = lm.tile;
        eventKind = 'LANDMARK';
        eventText = `${actor.name} drew ${card.label} → zoomed to Tile ${targetPos}!`;
        soundEngine.playLadderClimb();
      } else if (card.color) {
        targetPos = findNextCandyColorTile(
          currentPos,
          card.color,
          card.count ?? 1
        );
        eventText = `${actor.name} drew ${card.label} → Tile ${targetPos}!`;
        soundEngine.playDaub();
      }

      const nextSkipMap = { ...cl.skipNextTurn, [actorId]: false };
      const shortcut = CANDY_LAND_SHORTCUTS.find((s) => s.from === targetPos);
      const licoriceName = CANDY_LAND_LICORICE_TILES[targetPos];

      if (shortcut) {
        targetPos = shortcut.to;
        eventKind = 'SHORTCUT';
        eventText = `${actor.name} drew ${card.label} & rode ${shortcut.label} to Tile ${targetPos}!`;
        setTimeout(() => soundEngine.playLadderClimb(), 150);
      } else if (licoriceName) {
        nextSkipMap[actorId] = true;
        eventKind = 'LICORICE';
        eventText = `${actor.name} drew ${card.label} → stuck in ${licoriceName} (Tile ${targetPos})! Next turn skipped.`;
        setTimeout(() => soundEngine.playSnakeSlide(), 150);
      }

      const nextPositions = { ...cl.positions, [actorId]: targetPos };
      const nextPlayers = cur.players.map((p) =>
        p.id === actorId ? { ...p, daubCount: targetPos } : p
      );

      if (targetPos >= CANDY_LAND_TOTAL_TILES) {
        const record: WinnerRecord = {
          id: `${Date.now()}-${actorId}-CANDY`,
          playerId: actorId,
          playerName: actor.name,
          pattern: 'CANDY_LAND_WIN',
          patternLabel: 'Reached Candy Castle',
          claimedAt: Date.now(),
          callCountAtWin: cur.turnIndex + 1,
        };
        setTimeout(() => {
          setWinnerBanner(record);
          fireCelebration();
        }, 120);
        return {
          ...cur,
          phase: 'FINISHED',
          turnIndex: cur.turnIndex + 1,
          activeTurnPlayerId: null,
          players: nextPlayers,
          winners: [...cur.winners, record],
          candyLandState: {
            ...cl,
            positions: nextPositions,
            skipNextTurn: nextSkipMap,
            lastCard: card,
            lastActorId: actorId,
            lastEventKind: 'WIN',
            lastEventText: `${actor.name} drew ${card.label} and reached Candy Castle!`,
          },
        };
      }

      let nextTurnId = getNextPlayerId(cur.players, actorId);
      const skippedNames: string[] = [];
      let safety = 0;
      while (nextSkipMap[nextTurnId] && safety < cur.players.length) {
        const skipped = cur.players.find((p) => p.id === nextTurnId);
        if (skipped) skippedNames.push(skipped.name);
        nextSkipMap[nextTurnId] = false;
        nextTurnId = getNextPlayerId(cur.players, nextTurnId);
        safety++;
      }

      if (skippedNames.length > 0) {
        eventText = `${eventText} (${skippedNames.join(', ')} skipped due to Sticky Licorice!)`;
        if (eventKind === 'MOVE') eventKind = 'SKIP';
      }

      return {
        ...cur,
        turnIndex: cur.turnIndex + 1,
        activeTurnPlayerId: nextTurnId,
        players: nextPlayers,
        candyLandState: {
          ...cl,
          positions: nextPositions,
          skipNextTurn: nextSkipMap,
          lastCard: card,
          lastActorId: actorId,
          lastEventKind: eventKind,
          lastEventText: eventText,
        },
      };
    });
  }, [fireCelebration]);

  const handleUpdateCoinPack = useCallback((coinPack: CoinIconPackId) => {
    setRoomState((cur) => {
      if (!cur.activeTurnPlayerId) return cur;
      const targetId = cur.activeTurnPlayerId;
      return {
        ...cur,
        players: cur.players.map((p) =>
          p.id === targetId ? { ...p, coinPack } : p
        ),
      };
    });
  }, []);

  const handlePlayAgain = useCallback(() => {
    setWinnerBanner(null);
    setRoomState((cur) =>
      buildOfflineRoomState(
        cur.mode as OfflineBoardMode,
        cur.players.map((p) => p.name),
        cur.players.map((p) => p.coinPack ?? 'ROYALTY'),
        cur.snakesLaddersDifficulty ?? 'EASY',
        cur.roundNumber + 1
      )
    );
  }, []);

  const handleFinishRound = useCallback(() => {
    setRoomState((cur) => ({ ...cur, phase: 'FINISHED' }));
  }, []);

  const activeActorId = roomState.activeTurnPlayerId ?? roomState.players[0]?.id ?? '';

  return (
    <>
      <BoardGameArena
        roomState={roomState}
        myPlayerId={activeActorId}
        isHost
        theme={theme}
        customTheme={customTheme}
        bottomDockVisible={bottomDockVisible}
        passAndPlay
        onRollDice={handleRollDice}
        onMoveLudoToken={handleMoveLudoToken}
        onDrawCandyCard={handleDrawCandyCard}
        onUpdateMyCoinPack={handleUpdateCoinPack}
        onPlayAgain={handlePlayAgain}
        onFinishRound={handleFinishRound}
      />

      <WinnerModal
        winner={winnerBanner}
        roomState={roomState}
        isHost
        onDismiss={() => setWinnerBanner(null)}
        onPlayAgain={handlePlayAgain}
      />
    </>
  );
}
