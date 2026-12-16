import test from 'node:test';
import assert from 'node:assert/strict';
import { io as connect } from 'socket.io-client';
import { createGameServer } from '../src/server.js';

function startServer(options) {
  const instance = createGameServer(options);
  return new Promise((resolve) => {
    instance.server.listen(0, '127.0.0.1', () => {
      resolve({ ...instance, url: `http://127.0.0.1:${instance.server.address().port}` });
    });
  });
}

const call = (socket, event, payload = {}) => new Promise((resolve) => socket.emit(event, payload, resolve));
const once = (socket, event) => new Promise((resolve) => socket.once(event, resolve));

test('create, join, start, and play an online match', async (t) => {
  const { server, io, url } = await startServer();
  const host = connect(url, { transports: ['websocket'] });
  const guest = connect(url, { transports: ['websocket'] });
  t.after(() => {
    host.close();
    guest.close();
    io.close();
    server.close();
  });

  const created = await call(host, 'create_room', { name: 'Ana', capacity: 3 });
  assert.equal(created.ok, true);
  const { code } = created.data.room;
  assert.match(code, /^[A-Z2-9]{6}$/);
  assert.equal(created.data.room.difficulty, 'Extreme', 'rooms default to Extreme');

  assert.equal((await call(guest, 'join_room', { code: 'NOPE00' })).ok, false);
  const joined = await call(guest, 'join_room', { code, name: 'Ben' });
  assert.equal(joined.ok, true);
  assert.equal(joined.data.room.players.length, 2);
  assert.deepEqual(joined.data.room.players.map((player) => player.color), ['red', 'yellow']);
  assert.equal(joined.data.room.players[0].secret, undefined, 'secrets are never broadcast');

  assert.equal((await call(guest, 'add_bot')).ok, false, 'only the host adds bots');
  assert.equal((await call(host, 'add_bot')).ok, true);
  assert.equal((await call(host, 'start_game')).ok, false, 'guest is not ready');
  await call(guest, 'player_ready', { ready: true });

  const started = once(guest, 'game_started');
  assert.equal((await call(host, 'start_game')).ok, true);
  const { game } = await started;
  assert.equal(game.players.length, 3);
  assert.equal(game.players[0].color, 'red');

  assert.equal((await call(guest, 'roll_dice')).ok, false, 'not the guest turn');
  const rolled = once(guest, 'dice_rolled');
  assert.equal((await call(host, 'roll_dice')).ok, true);
  const roll = await rolled;
  assert.ok(roll.value >= 1 && roll.value <= 6);

  const state = await call(host, 'request_game_state');
  assert.equal(state.ok, true);
  assert.equal(state.data.room.status, 'playing');
});

test('a disconnected player can reconnect with their credential', async (t) => {
  const { server, io, url } = await startServer();
  const host = connect(url, { transports: ['websocket'] });
  t.after(() => {
    io.close();
    server.close();
  });
  const created = await call(host, 'create_room', { name: 'Ana', bots: 1, difficulty: 'Hard' });
  const { room, playerId, secret } = created.data;
  assert.equal(room.difficulty, 'Hard');
  assert.equal(room.players[1].difficulty, 'Hard', 'bots play at the room difficulty');
  assert.equal((await call(host, 'start_game')).ok, true);
  host.close();

  const again = connect(url, { transports: ['websocket'] });
  t.after(() => again.close());
  assert.equal((await call(again, 'reconnect_player', { code: room.code, playerId, secret: 'x'.repeat(32) })).ok, false);
  const rejoined = await call(again, 'reconnect_player', { code: room.code, playerId, secret });
  assert.equal(rejoined.ok, true);
  assert.equal(rejoined.data.game.players.length, 2);
  assert.equal(rejoined.data.game.killChance, 0.5, 'Hard rooms use a 50% kill chance');
});

// A started match with one connected socket per name, first name hosting.
async function startMatch(t, names, { seatHoldMs, bots = 0 } = {}) {
  const { server, io, url, rooms } = await startServer({ seatHoldMs });
  const sockets = names.map(() => connect(url, { transports: ['websocket'], reconnection: false }));
  t.after(() => {
    sockets.forEach((socket) => socket.close());
    io.close();
    server.close();
  });
  const seats = [(await call(sockets[0], 'create_room', { name: names[0], bots })).data];
  const { code } = seats[0].room;
  for (let index = 1; index < names.length; index += 1) {
    seats.push((await call(sockets[index], 'join_room', { code, name: names[index] })).data);
    await call(sockets[index], 'player_ready', { ready: true });
  }
  assert.equal((await call(sockets[0], 'start_game')).ok, true);
  return { sockets, seats, code, url, rooms };
}

test('leaving removes the player and the last one wins', async (t) => {
  const { sockets: [ana, ben, cat], seats } = await startMatch(t, ['Ana', 'Ben', 'Cat']);
  const left = once(ben, 'player_left');
  await call(ana, 'pause_game');
  await call(ana, 'leave_room'); // it was Ana's turn, and Ana had paused
  assert.equal((await left).name, 'Ana');
  let { data } = await call(ben, 'request_game_state');
  assert.deepEqual(data.game.players.map((player) => player.name).sort(), ['Ben', 'Cat']);
  assert.ok(data.game.players.every((player) => !player.isBot), 'no bot takes the seat');
  assert.equal(data.game.phase, 'rolling');
  assert.equal(data.room.paused, false);

  const won = once(ben, 'player_won');
  await call(cat, 'leave_room');
  assert.equal((await won).playerId, seats[1].playerId);
  ({ data } = await call(ben, 'request_game_state'));
  assert.equal(data.game.winnerId, seats[1].playerId);
  assert.equal(data.room.status, 'finished');
});

test('a dropped player is never played by a bot, and is out after the hold time', async (t) => {
  const { sockets: [ana, ben], seats } = await startMatch(t, ['Ana', 'Ben'], { seatHoldMs: 1300 });
  const rolls = [];
  ben.on('dice_rolled', (event) => rolls.push(event));
  const won = once(ben, 'player_won');
  ana.close();
  assert.equal((await won).playerId, seats[1].playerId);
  assert.equal(rolls.length, 0);
});

test('a player who returns in time keeps their seat, even if the old connection closes later', async (t) => {
  const { sockets: [ana, ben], seats, code, url, rooms } = await startMatch(t, ['Ana', 'Ben'], { seatHoldMs: 100 });
  const again = connect(url, { transports: ['websocket'] });
  t.after(() => again.close());
  const { playerId, secret } = seats[0];
  const state = once(again, 'game_state');
  assert.equal((await call(again, 'reconnect_player', { code, playerId, secret })).ok, true);
  assert.equal((await state).game.players.length, 2);
  ana.close();
  await new Promise((resolve) => setTimeout(resolve, 250));
  assert.equal(rooms.get(code).status, 'playing');
  assert.equal((await call(ben, 'request_game_state')).data.game.players.length, 2);
});

test('when everyone drops, nobody loses until someone is back', async (t) => {
  const { sockets: [ana, ben], seats, code, url, rooms } = await startMatch(t, ['Ana', 'Ben'], { seatHoldMs: 100 });
  ana.close();
  ben.close();
  await new Promise((resolve) => setTimeout(resolve, 250));
  assert.equal(rooms.get(code).game.players.length, 2);
  const again = connect(url, { transports: ['websocket'] });
  t.after(() => again.close());
  const won = once(again, 'player_won');
  const { playerId, secret } = seats[1];
  assert.equal((await call(again, 'reconnect_player', { code, playerId, secret })).ok, true);
  assert.equal((await won).playerId, playerId);
});

test('bots added by the host play on after a player leaves', async (t) => {
  const { sockets: [ana, ben] } = await startMatch(t, ['Ana', 'Ben'], { bots: 1 });
  await call(ana, 'leave_room');
  const { data } = await call(ben, 'request_game_state');
  assert.equal(data.game.phase === 'finished', false);
  assert.deepEqual(data.game.players.map((player) => player.isBot).sort(), [false, true]);
});
