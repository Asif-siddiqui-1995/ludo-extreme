import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/game/rules.js';
import {
  BASE,
  HOME_PROGRESS,
  createGame,
  findKillChain,
  moveToken,
  rollDice,
} from '../src/game/rules.js';
import { chooseBotMove } from '../src/game/rules.js';

const twoPlayers = () => createGame([
  { id: 'a', color: 'red' },
  { id: 'b', color: 'yellow' },
]);

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

test('a six is needed to release a token', () => {
  const rolled = rollDice(twoPlayers(), Math.random, 3);
  assert.equal(rolled.state.currentPlayerIndex, 1);
  assert.ok(rolled.events.some((event) => event.type === 'no_moves'));

  const six = rollDice(twoPlayers(), Math.random, 6);
  assert.equal(six.state.phase, 'moving');
  assert.equal(six.state.validMoves.length, 4);
  const moved = moveToken(six.state, 0);
  assert.equal(moved.state.players[0].tokens[0].progress, 0);
  assert.equal(moved.state.currentPlayerIndex, 0, 'a six grants another roll');
});

test('players are ordered clockwise regardless of input order', () => {
  const game = createGame([{ color: 'blue' }, { color: 'red' }, { color: 'green' }]);
  assert.deepEqual(game.players.map((player) => player.color), ['red', 'green', 'blue']);
});

test('landing on an opponent captures it and grants an extra turn', () => {
  const game = twoPlayers();
  game.players[0].tokens[0].progress = 10; // red, absolute 10
  game.players[1].tokens[0].progress = 38; // yellow, absolute (26+38)%52 = 12
  const rolled = rollDice(game, Math.random, 2);
  const moved = moveToken(rolled.state, 0);
  assert.equal(moved.state.players[1].tokens[0].progress, BASE);
  assert.equal(moved.state.currentPlayerIndex, 0);
  assert.ok(moved.events.some((event) => event.type === 'token_captured'));
});

test('safe squares prevent capture', () => {
  const game = twoPlayers();
  game.players[0].tokens[0].progress = 5; // red abs 5 -> 8 is safe
  game.players[1].tokens[0].progress = 34; // yellow abs 8
  const moved = moveToken(rollDice(game, Math.random, 3).state, 0);
  assert.equal(moved.state.players[1].tokens[0].progress, 34);
});

test('an exact roll is required to reach home', () => {
  const game = twoPlayers();
  game.players[0].tokens[0].progress = 54;
  const rolled = rollDice(game, Math.random, 5);
  assert.ok(rolled.events.some((event) => event.type === 'no_moves'));
  const ready = twoPlayers();
  ready.players[0].tokens[0].progress = 54;
  const home = moveToken(rollDice(ready, Math.random, 2).state, 0);
  assert.equal(home.state.players[0].tokens[0].progress, HOME_PROGRESS);
});

test('three sixes forfeit the turn', () => {
  let state = twoPlayers();
  state.players[0].tokens[0].progress = 20;
  for (let index = 0; index < 2; index += 1) {
    state = moveToken(rollDice(state, Math.random, 6).state, 0).state;
  }
  const third = rollDice(state, Math.random, 6);
  assert.equal(third.state.currentPlayerIndex, 1);
  assert.ok(third.events.some((event) => event.type === 'three_sixes'));
});

test('the dice never roll a third six in a row', () => {
  let state = twoPlayers();
  state.players[0].tokens[0].progress = 20;
  for (let index = 0; index < 2; index += 1) {
    state = moveToken(rollDice(state, Math.random, 6).state, 0).state;
  }
  assert.equal(state.consecutiveSixes, 2);
  // An rng at the top of its range would normally give a 6.
  assert.notEqual(rollDice(state, () => 0.999).state.dice, 6);
  for (let index = 0; index < 500; index += 1) {
    assert.notEqual(rollDice(state).state.dice, 6);
  }
  // With fewer than two sixes, a 6 is still possible.
  const fresh = twoPlayers();
  fresh.players[0].tokens[0].progress = 20;
  assert.equal(rollDice(fresh, () => 0.999).state.dice, 6);
});

test('a token is only knocked out when an opponent lands exactly on it', () => {
  const game = twoPlayers();
  game.players[0].tokens[0].progress = 10; // red moves to absolute 14
  game.players[1].tokens[0].progress = 36; // yellow at absolute 10, 4 behind red after the move
  const moved = moveToken(rollDice(game, Math.random, 4).state, 0);
  assert.equal(moved.state.currentPlayerIndex, 1);

  // Yellow rolls a 3 and stops one square short: red is untouched, and stays put on its next turn.
  const near = moveToken(rollDice(moved.state, Math.random, 3).state, 0);
  assert.equal(near.state.players[0].tokens[0].progress, 14);
  assert.ok(!near.events.some((event) => event.type === 'token_captured'));
  const redTurn = rollDice(near.state, Math.random, 2);
  assert.equal(redTurn.state.players[0].tokens[0].progress, 14, 'nothing happens at the start of a turn');

  // Yellow rolling exactly 4 lands on red and captures it.
  const hit = moveToken(rollDice(moved.state, Math.random, 4).state, 0);
  assert.equal(hit.state.players[0].tokens[0].progress, BASE);
  assert.ok(hit.events.some((event) => event.type === 'token_captured'));
});

test('invalid actions are rejected without changing state', () => {
  const game = twoPlayers();
  assert.equal(moveToken(game, 0).ok, false);
  const rolled = rollDice(game, Math.random, 6);
  assert.equal(rollDice(rolled.state).ok, false);
  assert.equal(moveToken(rolled.state, 9).ok, false);
});

test('bot games always finish with a winner', () => {
  // The 85% kill rule makes games long (especially with 4 players), so the
  // step limit is generous; the point is that every game still ends.
  const setups = [
    ...Array.from({ length: 12 }, (_, seed) => ({ seed: seed + 1, colors: ['red', 'yellow'] })),
    ...Array.from({ length: 3 }, (_, seed) => ({ seed: seed + 100, colors: ['red', 'green', 'yellow', 'blue'] })),
  ];
  for (const { seed, colors } of setups) {
    const rng = seeded(seed * 97);
    let state = createGame(colors.map((color) => ({ color, isBot: true })));
    let steps = 0;
    while (state.phase !== 'finished') {
      steps += 1;
      assert.ok(steps < 150000, 'game should finish');
      const result = state.phase === 'rolling'
        ? rollDice(state, rng)
        : moveToken(state, chooseBotMove(state));
      assert.ok(result.ok, result.error);
      state = result.state;
      for (const player of state.players) {
        const squares = player.tokens.map((token) => token.progress).filter((p) => p !== BASE && p !== HOME_PROGRESS);
        assert.equal(new Set(squares).size, squares.length, 'own tokens never share a square');
      }
    }
    const winner = state.players.find((player) => player.id === state.winnerId);
    assert.ok(winner.tokens.every((token) => token.progress === HOME_PROGRESS));
  }
});

// ---- One token per square ----
test('the dice never shows a number that puts two own tokens on one square', () => {
  const game = twoPlayers();
  game.players[0].tokens[0].progress = 10;
  game.players[0].tokens[1].progress = 13;
  game.players[0].tokens[2].progress = 0; // a 6 would release the last token onto it
  const seen = new Set();
  for (let index = 0; index < 2000; index += 1) seen.add(rollDice(game).state.dice);
  assert.deepEqual([...seen].sort(), [1, 2, 4, 5]);
});

test('a token cannot move onto its own color, except at home', () => {
  const game = twoPlayers();
  game.players[0].tokens[0].progress = 10;
  game.players[0].tokens[1].progress = 13;
  assert.deepEqual(rollDice(game, Math.random, 3).state.validMoves.map((move) => move.tokenIndex), [1]);

  game.players[0].tokens[0].progress = 54;
  game.players[0].tokens[1].progress = HOME_PROGRESS;
  assert.deepEqual(rollDice(game, Math.random, 2).state.validMoves.map((move) => move.to), [HOME_PROGRESS]);
});

test('when every number would clash, a roll still leaves a legal move', () => {
  const game = twoPlayers();
  [0, 1, 4, 6].forEach((progress, index) => { game.players[0].tokens[index].progress = progress; });
  for (let index = 0; index < 200; index += 1) {
    const { state } = rollDice(game);
    assert.equal(state.phase, 'moving');
    assert.ok(state.validMoves.every((move) => ![0, 1, 4, 6].includes(move.to)));
  }
});

test('a kill is not lined up with a number that would make own tokens share', () => {
  const game = redVsGreen();
  game.players[0].tokens[0].progress = 10;
  game.players[0].tokens[1].progress = 20;
  game.players[0].tokens[2].progress = 24; // 4 ahead of the token on 20
  game.players[1].tokens[0].progress = greenAt(14); // a 4 would kill
  for (let index = 0; index < 500; index += 1) assert.notEqual(rollDice(game).state.dice, 4);
});

// ---- EXTREME kill rule: 85% lined-up rolls ----
const yellowAt = (absolute) => (absolute - 26 + 52) % 52; // yellow progress for an absolute square
const always = (value) => () => value;
// Green tokens early in their lap, so they are not in the protected near-home stretch.
const greenAt = (absolute) => (absolute - 13 + 52) % 52;
const redVsGreen = () => createGame([{ id: 'a', color: 'red' }, { id: 'b', color: 'green' }]);

test('a token within reach gets the exact killing roll when the 85% check passes', () => {
  const game = redVsGreen();
  game.players[0].tokens[0].progress = 10;
  game.players[1].tokens[0].progress = greenAt(14); // 4 squares ahead of red
  const rolled = rollDice(game, always(0.5)); // 0.5 < 0.85: kill lined up
  assert.equal(rolled.state.dice, 4);
  assert.equal(rolled.state.killTarget, 0);
  const moved = moveToken(rolled.state, 0);
  assert.equal(moved.state.players[1].tokens[0].progress, BASE);

  const missed = rollDice(game, always(0.9)); // the other 15%
  assert.notEqual(missed.state.dice, 4, 'an unlucky roll never hits the kill number');
});

test('a kill up to 17 squares away is lined up as 6, 6, then the rest', () => {
  let state = redVsGreen();
  state.players[0].tokens[0].progress = 10;
  state.players[1].tokens[0].progress = greenAt(23); // 13 squares ahead
  const rolls = [];
  for (let step = 0; step < 3; step += 1) {
    const rolled = rollDice(state, always(0.5));
    rolls.push(rolled.state.dice);
    state = moveToken(rolled.state, rolled.state.killTarget).state;
  }
  assert.deepEqual(rolls, [6, 6, 1]);
  assert.equal(state.players[1].tokens[0].progress, BASE);
});

test('from base the dice gives a 6 to come out, then the killing number', () => {
  let state = twoPlayers();
  state.players[1].tokens[0].progress = yellowAt(3); // 3 squares past red's start
  const release = rollDice(state, always(0.5));
  assert.equal(release.state.dice, 6);
  state = moveToken(release.state, release.state.killTarget).state;
  const kill = rollDice(state, always(0.5));
  assert.equal(kill.state.dice, 3);
  state = moveToken(kill.state, kill.state.killTarget).state;
  assert.equal(state.players[1].tokens[0].progress, BASE);
});

test('safe squares, out-of-reach tokens and a third six are never lined up', () => {
  const safe = twoPlayers();
  safe.players[0].tokens[0].progress = 4;
  safe.players[1].tokens[0].progress = yellowAt(8); // star square
  assert.equal(findKillChain(safe), null);

  const far = twoPlayers();
  far.players[0].tokens[0].progress = 10;
  far.players[1].tokens[0].progress = yellowAt(28); // 18 squares ahead
  assert.equal(findKillChain(far), null);

  const twoSixes = twoPlayers();
  twoSixes.players[0].tokens[0].progress = 10;
  twoSixes.players[1].tokens[0].progress = yellowAt(17); // 7 needs another six
  twoSixes.consecutiveSixes = 2;
  assert.equal(findKillChain(twoSixes), null);
});

test('the kill roll comes up 85% of the time', () => {
  const game = redVsGreen();
  game.players[0].tokens[0].progress = 10;
  game.players[1].tokens[0].progress = greenAt(15);
  let hits = 0;
  const trials = 20000;
  for (let index = 0; index < trials; index += 1) {
    if (rollDice(game).state.dice === 5) hits += 1;
  }
  const rate = hits / trials;
  assert.ok(rate > 0.83 && rate < 0.87, `rate was ${rate}`);
});

test('each difficulty lines up kills at its own rate', () => {
  const expected = { Easy: 1 / 6, Normal: 0.25, Hard: 0.5, Extreme: 0.85 };
  for (const [difficulty, target] of Object.entries(expected)) {
    const game = createGame([{ id: 'a', color: 'red' }, { id: 'b', color: 'green' }], { difficulty });
    assert.equal(game.difficulty, difficulty);
    game.players[0].tokens[0].progress = 10;
    game.players[1].tokens[0].progress = greenAt(15); // a 5 kills
    let hits = 0;
    const trials = 20000;
    for (let index = 0; index < trials; index += 1) {
      const rolled = rollDice(game).state;
      if (rolled.dice === 5) hits += 1;
      if (difficulty === 'Easy') assert.equal(rolled.killTarget, null, 'Easy never lines up a kill');
    }
    const rate = hits / trials;
    // Easy is plain fair dice: a 5 comes up 1 time in 6.
    assert.ok(Math.abs(rate - target) < 0.02, `${difficulty}: rate was ${rate}`);
  }
});

test('unknown difficulties fall back to Extreme', () => {
  assert.equal(createGame([{ color: 'red' }, { color: 'green' }]).killChance, 0.85);
  assert.equal(createGame([{ color: 'red' }, { color: 'green' }], { difficulty: 'Insane' }).difficulty, 'Extreme');
});

test('tokens on the last stretch before their home lane are protected from lined-up kills', () => {
  const game = twoPlayers();
  game.players[0].tokens[0].progress = 10;
  game.players[1].tokens[0].progress = yellowAt(14); // yellow progress 40: near home
  assert.equal(game.players[1].tokens[0].progress, 40);
  assert.equal(findKillChain(game), null);
  // ...but an ordinary roll that happens to land on it still captures.
  const moved = moveToken(rollDice(game, Math.random, 4).state, 0);
  assert.equal(moved.state.players[1].tokens[0].progress, BASE);
});

test('removing a player keeps the turn with whoever should play next', () => {
  const start = { ...rules.createGame(rules.COLORS.map((color) => ({ id: color, color }))), currentPlayerIndex: 1 };
  const turnAfter = (id, index = 1) => {
    const { state } = rules.removePlayer({ ...start, currentPlayerIndex: index }, id);
    return rules.currentPlayer(state).id;
  };
  assert.equal(turnAfter('red'), 'green', 'someone earlier in the order left');
  assert.equal(turnAfter('blue'), 'green', 'someone later in the order left');
  assert.equal(turnAfter('green'), 'yellow', 'the current player left');
  assert.equal(turnAfter('red', 0), 'green', 'the first player left on their turn');
  assert.equal(turnAfter('blue', 3), 'red', 'the last player left on their turn');
});
