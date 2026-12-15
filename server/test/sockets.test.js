import test from 'node:test';
import assert from 'node:assert/strict';
import { io as connect } from 'socket.io-client';
import { createGameServer } from '../src/server.js';

function startServer() {
  const instance = createGameServer();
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
