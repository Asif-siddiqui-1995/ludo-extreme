import { useCallback, useEffect, useRef, useState } from 'react';
import { chooseBotMove } from './bot';
import { createGame, moveToken, rollDice } from './engine';
import { call, getSocket, leaveRoom, onSeatLost } from '../socket/socketClient';

const BOT_DELAY_MS = 900;
const LEFT_NOTICE_MS = 4000;
const CAPTURE_EXTRA_MS = 1500; // let the capture animation play before the bot acts again

// The last roll stays visible on the roller's panel even after the turn passes.
function lastRollFrom(events, previous) {
  const rolled = events.filter((event) => event.type === 'dice_rolled').pop();
  return rolled ? { playerId: rolled.playerId, value: rolled.value, key: (previous?.key || 0) + 1 } : previous;
}
const hasReset = (events) => events.some((event) => event.type === 'token_captured');

// Local pass-and-play and bot matches: the engine runs on the device.
export function useLocalGame(players, { active, onEvents, difficulty }) {
  const [game, setGame] = useState(() => createGame(players, { difficulty }));
  const [lastRoll, setLastRoll] = useState(null);
  const [botDelay, setBotDelay] = useState(BOT_DELAY_MS);
  const onEventsRef = useRef(onEvents);
  onEventsRef.current = onEvents;

  const apply = useCallback((result) => {
    if (!result.ok) return;
    setGame(result.state);
    setLastRoll((previous) => lastRollFrom(result.events, previous));
    setBotDelay(BOT_DELAY_MS + (hasReset(result.events) ? CAPTURE_EXTRA_MS : 0));
    onEventsRef.current?.(result.events, result.state);
  }, []);

  const current = game.players[game.currentPlayerIndex];

  useEffect(() => {
    if (!active || !current.isBot || game.phase === 'finished') return undefined;
    const timer = setTimeout(() => {
      apply(game.phase === 'rolling'
        ? rollDice(game)
        : moveToken(game, chooseBotMove(game)));
    }, botDelay);
    return () => clearTimeout(timer);
  }, [active, apply, botDelay, current, game]);

  return {
    game,
    lastRoll,
    canAct: !current.isBot && game.phase !== 'finished',
    paused: false,
    roll: () => apply(rollDice(game)),
    move: (tokenIndex) => apply(moveToken(game, tokenIndex)),
    error: null,
  };
}

// Online matches: the server is authoritative; we render what it sends.
export function useOnlineGame({ playerId, initialGame, initialRoom }, { onEvents }) {
  const [game, setGame] = useState(initialGame);
  const [room, setRoom] = useState(initialRoom);
  const [lastRoll, setLastRoll] = useState(null);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(true);
  const [seatLost, setSeatLost] = useState(false);
  const [leaver, setLeaver] = useState(null); // name of whoever left a moment ago
  const onEventsRef = useRef(onEvents);
  onEventsRef.current = onEvents;

  useEffect(() => {
    const socket = getSocket();
    const onState = ({ game: nextGame, room: nextRoom, events = [] }) => {
      if (nextGame) setGame(nextGame);
      if (nextRoom) setRoom(nextRoom);
      setLastRoll((previous) => lastRollFrom(events, previous));
      if (nextGame && events.length) {
        onEventsRef.current?.(events, nextGame);
      }
    };
    const onRoom = (nextRoom) => setRoom(nextRoom);
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    let leaverTimer;
    const onLeft = ({ name }) => {
      setLeaver(name);
      clearTimeout(leaverTimer);
      leaverTimer = setTimeout(() => setLeaver(null), LEFT_NOTICE_MS);
    };
    onSeatLost(() => setSeatLost(true));
    socket.on('player_left', onLeft);
    socket.on('game_state', onState);
    socket.on('room_updated', onRoom);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    call('request_game_state').then((response) => {
      if (response.ok) onState(response.data);
    });
    return () => {
      clearTimeout(leaverTimer);
      onSeatLost(null);
      socket.off('player_left', onLeft);
      socket.off('game_state', onState);
      socket.off('room_updated', onRoom);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  // Leaving the game screen leaves the room and the match.
  useEffect(() => () => leaveRoom(), []);

  const send = useCallback(async (event, payload) => {
    const response = await call(event, payload);
    setError(response.ok ? null : response.message);
  }, []);

  const current = game.players[game.currentPlayerIndex];
  const dropped = room?.players.find((player) => !player.isBot && !player.connected && player.id !== playerId);
  let info = null;
  if (!connected) info = 'Connection lost. Reconnecting…';
  else if (leaver) info = `${leaver} left the match`;
  else if (dropped && game.phase !== 'finished') info = `${dropped.name} lost connection. Waiting for them…`;
  return {
    game,
    room,
    info,
    lastRoll,
    connected,
    canAct: connected && !seatLost && current.id === playerId && game.phase !== 'finished' && !room?.paused,
    paused: Boolean(room?.paused),
    roll: () => send('roll_dice'),
    move: (tokenIndex) => send('move_token', { tokenIndex }),
    pause: () => send('pause_game'),
    resume: () => send('resume_game'),
    error: seatLost ? 'You were away too long and left the match' : error,
  };
}
