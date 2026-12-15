import test from 'node:test';
import assert from 'node:assert/strict';
import { planAnimation, progressMap } from '../../mobile/src/game/animationPlan.js';
import { layoutTokens, moveKeyframes, shuffleKeyframes } from '../../mobile/src/game/tokenMotion.js';
import { BASE, createGame, moveToken, rollDice } from '../src/game/rules.js';

test('a normal move hops one square at a time with a hop sound each', () => {
  const plan = planAnimation({ 'red-0': 10 }, { 'red-0': 14 });
  const { segments, delay } = plan.tracks['red-0'];
  assert.equal(delay, 0);
  assert.deepEqual(segments.map((s) => [s.a, s.b]), [[10, 11], [11, 12], [12, 13], [13, 14]]);
  assert.equal(plan.sounds.filter((s) => s.name === 'hop').length, 4);
  assert.ok(!plan.sounds.some((s) => s.name === 'capture'));
});

test('leaving base is one jump onto the start square', () => {
  const plan = planAnimation({ 'red-0': BASE }, { 'red-0': 0 });
  assert.deepEqual(plan.tracks['red-0'].segments.map((s) => [s.a, s.b]), [[BASE, 0]]);
});

test('a captured token runs backwards after the attacker lands, then jumps into base', () => {
  const game = createGame([{ id: 'a', color: 'red' }, { id: 'b', color: 'yellow' }]);
  game.players[0].tokens[0].progress = 10;
  game.players[1].tokens[0].progress = 38; // same square red lands on with a 2
  const before = progressMap(game);
  const after = moveToken(rollDice(game, Math.random, 2).state, 0).state;
  const plan = planAnimation(before, progressMap(after));

  const attacker = plan.tracks['red-0'];
  const victim = plan.tracks['yellow-0'];
  const attackerEnd = attacker.segments.reduce((sum, s) => sum + s.ms, 0);
  assert.ok(victim.delay > attackerEnd, 'retreat starts after the attacker lands');

  const steps = victim.segments.map((s) => [s.a, s.b]);
  assert.deepEqual(steps[0], [38, 37], 'moves in the backward direction');
  assert.deepEqual(steps.at(-2), [1, 0], 'reaches its own start square');
  assert.deepEqual(steps.at(-1), [0, BASE], 'then enters its base');
  assert.equal(steps.length, 39);

  const capture = plan.sounds.find((s) => s.name === 'capture');
  assert.equal(capture.at, victim.delay);
  assert.equal(plan.duration, victim.delay + victim.segments.reduce((sum, s) => sum + s.ms, 0));
  assert.ok(plan.duration < 3000, 'long retreats are capped');
});

test('no position change means no animation', () => {
  assert.equal(planAnimation({ 'red-0': 5 }, { 'red-0': 5 }), null);
});

test('reaching home is celebrated once, in that color, as the last hop lands', () => {
  const plan = planAnimation({ 'green-2': 53 }, { 'green-2': 56 });
  assert.deepEqual(plan.sounds.filter((s) => s.name === 'home'), [{ at: plan.duration, name: 'home', color: 'green' }]);
  const short = planAnimation({ 'green-2': 50 }, { 'green-2': 55 });
  assert.ok(!short.sounds.some((s) => s.name === 'home'));
});

test('tokens flow through a move without stopping, and land exactly on their square', () => {
  const prev = { 'red-0': 10, 'red-1': -1 };
  const next = { 'red-0': 14, 'red-1': -1 };
  const plan = planAnimation(prev, next);
  for (const turns of [0, 1, 2, 3]) {
    const from = layoutTokens(prev, turns)['red-0'];
    const to = layoutTokens(next, turns)['red-0'];
    const frames = moveKeyframes('red-0', plan, from, to, turns);
    assert.deepEqual([frames[0].at, frames[0].x, frames[0].y], [0, from.x, from.y]);
    assert.deepEqual([frames.at(-1).at, frames.at(-1).x, frames.at(-1).y, frames.at(-1).lift], [1, to.x, to.y, 0]);
    const speeds = frames.slice(1).map((f, i) => {
      assert.ok(f.at > frames[i].at, 'time always moves forward');
      return Math.hypot(f.x - frames[i].x, f.y - frames[i].y) / (f.at - frames[i].at);
    });
    assert.ok(Math.min(...speeds) > 0, 'no pause between squares');
    assert.ok(Math.max(...frames.map((f) => f.lift)) > 0.5);
  }
});

test('a captured token waits for the attacker, then ends up in its base', () => {
  const prev = { 'red-0': 10, 'yellow-0': 38 };
  const next = { 'red-0': 12, 'yellow-0': -1 };
  const plan = planAnimation(prev, next);
  const from = layoutTokens(prev, 0)['yellow-0'];
  const to = layoutTokens(next, 0)['yellow-0'];
  const frames = moveKeyframes('yellow-0', plan, from, to, 0);
  assert.equal(frames[1].x, from.x);
  assert.equal(frames[1].at, plan.tracks['yellow-0'].delay / plan.duration);
  assert.deepEqual([frames.at(-1).x, frames.at(-1).y], [to.x, to.y]);
});

test('tokens sharing a square shrink and slide apart as another lands', () => {
  const prev = { 'red-0': 7, 'yellow-0': 34 }; // 8 is a star square
  const next = { 'red-0': 8, 'yellow-0': 34 };
  const before = layoutTokens(prev, 0)['yellow-0'];
  const after = layoutTokens(next, 0)['yellow-0'];
  assert.equal(before.scale, 1);
  assert.ok(after.scale < 1 && after.x !== before.x);
  const frames = shuffleKeyframes(planAnimation(prev, next), before, after);
  assert.equal(frames[0].scale, 1);
  assert.deepEqual([frames.at(-1).at, frames.at(-1).x, frames.at(-1).scale], [1, after.x, after.scale]);
});
