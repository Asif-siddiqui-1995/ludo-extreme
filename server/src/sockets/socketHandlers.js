import crypto from 'node:crypto';
import { chooseBotMove, cleanDifficulty, createGame, moveToken, removePlayer, rollDice } from '../game/rules.js';

const roomCodeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SEAT_ORDER = ['red', 'yellow', 'green', 'blue']; // two players sit opposite each other
const BOT_DELAY_MS = 900;
const CAPTURE_EXTRA_MS = 1500; // clients animate captured tokens running back to base
const FINISHED_ROOM_TTL_MS = 10 * 60 * 1000;
const SEAT_HOLD_MS = 30 * 1000; // how long a dropped player can take to come back
const EVENTS_PER_SECOND = 20;
const BROADCAST_EVENTS = new Set([
  'turn_changed', 'dice_rolled', 'valid_moves', 'token_moved', 'token_captured', 'token_home',
  'player_won', 'game_completed',
]);

function makeRoomCode(rooms) {
  let code;
  do {
    code = '';
    for (let index = 0; index < 6; index += 1) {
      code += roomCodeAlphabet[crypto.randomInt(roomCodeAlphabet.length)];
    }
  } while (rooms.has(code));
  return code;
}

const secureRandom = () => crypto.randomInt(0, 2 ** 32) / 2 ** 32;
const cleanName = (value, fallback) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, 24) || fallback;
const clampInt = (value, min, max, fallback) => {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    capacity: room.capacity,
    difficulty: room.difficulty,
    status: room.status,
    paused: room.paused,
    players: room.players.map(({ id, name, color, isBot, difficulty, ready, connected }) => ({
      id, name, color, isBot, difficulty, ready, connected,
    })),
  };
}

export function registerSocketHandlers(io, { seatHoldMs = SEAT_HOLD_MS } = {}) {
  const rooms = new Map();

  const freeColor = (room) => SEAT_ORDER.find((color) => !room.players.some((player) => player.color === color));

  function addPlayer(room, fields) {
    const player = {
      id: crypto.randomUUID(),
      secret: crypto.randomBytes(16).toString('hex'),
      color: freeColor(room),
      ready: Boolean(fields.isBot),
      connected: true,
      isBot: false,
      difficulty: null,
      socketId: null,
      ...fields,
    };
    room.players.push(player);
    return player;
  }

  function broadcastRoom(room) {
    io.to(room.code).emit('room_updated', publicRoom(room));
  }

  function sendState(room, events = []) {
    io.to(room.code).emit('game_state', { room: publicRoom(room), game: room.game, events });
  }

  const hasHumanOnline = (room) => room.players.some((player) => !player.isBot && player.connected);

  function deleteRoomLater(room) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = setTimeout(() => deleteRoom(room), FINISHED_ROOM_TTL_MS).unref();
  }

  function deleteRoom(room) {
    clearTimeout(room.botTimer);
    clearTimeout(room.cleanupTimer);
    room.players.forEach((player) => clearTimeout(player.holdTimer));
    rooms.delete(room.code);
  }

  function applyResult(room, result) {
    room.game = result.state;
    room.lastHadReset = result.events.some((event) => event.type === 'token_captured');
    for (const event of result.events) {
      if (BROADCAST_EVENTS.has(event.type)) io.to(room.code).emit(event.type, event);
    }
    if (room.game.phase === 'finished') {
      room.status = 'finished';
      room.paused = false;
      deleteRoomLater(room);
    }
    sendState(room, result.events);
    scheduleAutomation(room);
  }

  // Plays the turns of the bots the host added. Nobody plays for a human.
  function scheduleAutomation(room) {
    clearTimeout(room.botTimer);
    if (room.status !== 'playing' || room.paused || !room.game) return;
    const current = room.game.players[room.game.currentPlayerIndex];
    if (!current.isBot || !hasHumanOnline(room)) return;
    room.botTimer = setTimeout(() => {
      if (room.status !== 'playing' || room.paused) return;
      const result = room.game.phase === 'rolling'
        ? rollDice(room.game, secureRandom)
        : moveToken(room.game, chooseBotMove(room.game));
      if (result.ok) applyResult(room, result);
    }, BOT_DELAY_MS + (room.lastHadReset ? CAPTURE_EXTRA_MS : 0));
  }

  // Takes a player out of the room and, during a match, out of the game.
  function removePlayerFromRoom(room, player) {
    clearTimeout(player.holdTimer);
    room.players = room.players.filter((candidate) => candidate !== player);
    io.to(room.code).emit('player_left', { playerId: player.id, name: player.name });
    const humans = room.players.filter((candidate) => !candidate.isBot);
    if (!humans.length) {
      deleteRoom(room);
      return;
    }
    if (room.hostId === player.id) {
      room.hostId = (humans.find((candidate) => candidate.connected) || humans[0]).id;
    }
    if (room.pausedBy === player.id) {
      room.paused = false;
      room.pausedBy = null;
    }
    broadcastRoom(room);
    if (room.status === 'playing') {
      const result = removePlayer(room.game, player.id);
      if (result.ok) applyResult(room, result);
    }
    if (!hasHumanOnline(room)) deleteRoomLater(room);
  }

  function leaveRoom(socket, room, player) {
    socket.leave(room.code);
    socket.data.code = null;
    socket.data.playerId = null;
    removePlayerFromRoom(room, player);
  }

  // Keeps the seat of a dropped player for a while. If everyone dropped, the
  // seats are kept until somebody is back, so nobody loses to an empty room.
  function holdSeat(room, player) {
    clearTimeout(player.holdTimer);
    player.holdTimer = setTimeout(() => {
      if (room.status === 'playing' && !player.connected && hasHumanOnline(room)) removePlayerFromRoom(room, player);
    }, seatHoldMs).unref();
  }

  io.on('connection', (socket) => {
    let windowStart = Date.now();
    let eventsInWindow = 0;
    socket.use((_packet, next) => {
      const now = Date.now();
      if (now - windowStart > 1000) {
        windowStart = now;
        eventsInWindow = 0;
      }
      eventsInWindow += 1;
      if (eventsInWindow > EVENTS_PER_SECOND) return next(new Error('Too many requests'));
      return next();
    });

    const reply = (acknowledge, response) => {
      if (typeof acknowledge === 'function') acknowledge(response);
    };
    const reject = (acknowledge, message) => {
      const response = { ok: false, message };
      reply(acknowledge, response);
      socket.emit('error', response);
    };

    const membership = () => {
      const room = rooms.get(socket.data.code);
      const player = room?.players.find((candidate) => candidate.id === socket.data.playerId);
      return room && player ? { room, player } : null;
    };

    // Wraps a handler so payloads are always objects and the caller is in a room.
    const inRoom = (handler) => (payload, acknowledge) => {
      if (typeof payload === 'function') [payload, acknowledge] = [{}, payload];
      const member = membership();
      if (!member) return reject(acknowledge, 'You are not in a room');
      return handler(member, payload && typeof payload === 'object' ? payload : {}, acknowledge);
    };

    const joinSocket = (room, player) => {
      const previous = membership();
      if (previous && previous.player !== player) leaveRoom(socket, previous.room, previous.player);
      player.socketId = socket.id;
      player.connected = true;
      socket.data.code = room.code;
      socket.data.playerId = player.id;
      socket.join(room.code);
    };

    socket.on('create_room', (payload = {}, acknowledge) => {
      if (typeof payload !== 'object' || payload === null) payload = {};
      const capacity = clampInt(payload.capacity, 2, 4, 4);
      const room = {
        code: makeRoomCode(rooms),
        status: 'waiting',
        capacity,
        difficulty: cleanDifficulty(payload.difficulty),
        paused: false,
        players: [],
        game: null,
        hostId: null,
      };
      rooms.set(room.code, room);
      const host = addPlayer(room, { name: cleanName(payload.name, 'Host'), ready: true });
      room.hostId = host.id;
      joinSocket(room, host);
      const bots = clampInt(payload.bots, 0, capacity - 1, 0);
      for (let index = 0; index < bots; index += 1) {
        addPlayer(room, { name: `Bot ${index + 1}`, isBot: true, difficulty: room.difficulty });
      }
      const data = { room: publicRoom(room), playerId: host.id, secret: host.secret };
      reply(acknowledge, { ok: true, data });
      socket.emit('room_created', data.room);
    });

    socket.on('join_room', (payload = {}, acknowledge) => {
      const code = String(payload?.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) return reject(acknowledge, 'Room not found');
      if (room.status !== 'waiting') return reject(acknowledge, 'That match has already started');
      if (room.players.length >= room.capacity) return reject(acknowledge, 'Room is full');
      const player = addPlayer(room, { name: cleanName(payload.name, 'Player') });
      joinSocket(room, player);
      socket.to(room.code).emit('player_joined', { playerId: player.id, name: player.name });
      broadcastRoom(room);
      socket.emit('room_joined', publicRoom(room));
      return reply(acknowledge, { ok: true, data: { room: publicRoom(room), playerId: player.id, secret: player.secret } });
    });

    socket.on('reconnect_player', (payload = {}, acknowledge) => {
      const room = rooms.get(String(payload?.code || '').toUpperCase());
      const player = room?.players.find((candidate) => candidate.id === payload.playerId);
      const secretOk = player && typeof payload.secret === 'string' && payload.secret.length === player.secret.length
        && crypto.timingSafeEqual(Buffer.from(payload.secret), Buffer.from(player.secret));
      if (!secretOk || player.isBot) return reject(acknowledge, 'Could not rejoin that room');
      const roomWasEmpty = !hasHumanOnline(room);
      if (room.status === 'playing') clearTimeout(room.cleanupTimer);
      clearTimeout(player.holdTimer);
      joinSocket(room, player);
      if (roomWasEmpty) {
        room.players.filter((candidate) => !candidate.isBot && !candidate.connected).forEach((candidate) => holdSeat(room, candidate));
      }
      broadcastRoom(room);
      if (room.game) socket.emit('game_state', { room: publicRoom(room), game: room.game, events: [] }); // catch up
      scheduleAutomation(room);
      return reply(acknowledge, { ok: true, data: { room: publicRoom(room), game: room.game } });
    });

    socket.on('leave_room', inRoom(({ room, player }, _payload, acknowledge) => {
      leaveRoom(socket, room, player);
      reply(acknowledge, { ok: true });
    }));

    socket.on('player_ready', inRoom(({ room, player }, payload, acknowledge) => {
      if (room.status !== 'waiting') return reject(acknowledge, 'Match already started');
      player.ready = payload.ready !== false;
      broadcastRoom(room);
      return reply(acknowledge, { ok: true });
    }));

    socket.on('add_bot', inRoom(({ room, player }, payload, acknowledge) => {
      if (room.hostId !== player.id) return reject(acknowledge, 'Only the host can add bots');
      if (room.status !== 'waiting') return reject(acknowledge, 'Match already started');
      if (room.players.length >= room.capacity) return reject(acknowledge, 'Room is full');
      const botNumber = room.players.filter((candidate) => candidate.isBot).length + 1;
      const bot = addPlayer(room, { name: `Bot ${botNumber}`, isBot: true, difficulty: room.difficulty });
      io.to(room.code).emit('player_joined', { playerId: bot.id, name: bot.name });
      broadcastRoom(room);
      return reply(acknowledge, { ok: true });
    }));

    socket.on('remove_bot', inRoom(({ room, player }, payload, acknowledge) => {
      if (room.hostId !== player.id) return reject(acknowledge, 'Only the host can remove bots');
      if (room.status !== 'waiting') return reject(acknowledge, 'Match already started');
      const bot = room.players.find((candidate) => candidate.id === payload.playerId && candidate.isBot);
      if (!bot) return reject(acknowledge, 'Bot not found');
      room.players = room.players.filter((candidate) => candidate !== bot);
      io.to(room.code).emit('player_left', { playerId: bot.id, name: bot.name });
      broadcastRoom(room);
      return reply(acknowledge, { ok: true });
    }));

    socket.on('start_game', inRoom(({ room, player }, _payload, acknowledge) => {
      if (room.hostId !== player.id) return reject(acknowledge, 'Only the host can start');
      if (room.status !== 'waiting') return reject(acknowledge, 'Match already started');
      if (room.players.length < 2) return reject(acknowledge, 'At least 2 players are needed');
      if (room.players.some((candidate) => !candidate.ready)) return reject(acknowledge, 'Everyone must be ready');
      room.game = createGame(room.players.map(({ id, name, color, isBot, difficulty }) => ({ id, name, color, isBot, difficulty })), { difficulty: room.difficulty });
      room.status = 'playing';
      room.paused = false;
      io.to(room.code).emit('game_started', { room: publicRoom(room), game: room.game });
      sendState(room);
      scheduleAutomation(room);
      return reply(acknowledge, { ok: true });
    }));

    const playerAction = (action) => inRoom(({ room, player }, payload, acknowledge) => {
      if (room.status !== 'playing' || !room.game) return reject(acknowledge, 'No match in progress');
      if (room.paused) return reject(acknowledge, 'Match is paused');
      const current = room.game.players[room.game.currentPlayerIndex];
      if (current.id !== player.id) return reject(acknowledge, 'It is not your turn');
      const result = action(room.game, payload);
      if (!result.ok) return reject(acknowledge, result.error);
      applyResult(room, result);
      return reply(acknowledge, { ok: true });
    });

    socket.on('roll_dice', playerAction((game) => rollDice(game, secureRandom)));
    socket.on('move_token', playerAction((game, payload) => moveToken(game, Number(payload.tokenIndex))));

    socket.on('request_game_state', inRoom(({ room }, _payload, acknowledge) => {
      reply(acknowledge, { ok: true, data: { room: publicRoom(room), game: room.game } });
    }));

    const setPaused = (paused) => inRoom(({ room, player }, _payload, acknowledge) => {
      if (room.status !== 'playing') return reject(acknowledge, 'No match in progress');
      room.paused = paused;
      room.pausedBy = paused ? player.id : null;
      io.to(room.code).emit(paused ? 'game_paused' : 'game_resumed', { code: room.code });
      sendState(room);
      scheduleAutomation(room);
      return reply(acknowledge, { ok: true });
    });
    socket.on('pause_game', setPaused(true));
    socket.on('resume_game', setPaused(false));

    socket.on('disconnect', () => {
      const member = membership();
      if (!member) return;
      const { room, player } = member;
      if (player.socketId !== socket.id) return; // already back on a new connection
      if (room.status === 'waiting') {
        leaveRoom(socket, room, player);
        return;
      }
      player.connected = false;
      player.socketId = null;
      holdSeat(room, player);
      if (!hasHumanOnline(room)) deleteRoomLater(room);
      broadcastRoom(room);
      scheduleAutomation(room);
    });
  });

  return { rooms };
}
