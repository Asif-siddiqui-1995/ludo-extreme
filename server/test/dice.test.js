import test from 'node:test';
import assert from 'node:assert/strict';
import { DICE_EXTENT, DICE_FACES, dicePose, projectDice } from '../../mobile/src/game/diceGeometry.js';

const numbers = (path) => path.match(/-?\d+\.\d+/g).map(Number);

test('a settled die lies straight and shows only the rolled value', () => {
  for (let value = 1; value <= 6; value += 1) {
    const { body, faces } = projectDice(dicePose(value));
    assert.equal(faces.length, 1);
    const [front] = faces;
    assert.equal(front.value, value);
    assert.equal(front.facing, 1);
    // Four body corners, all at the same distance: an upright square.
    assert.equal(new Set(numbers(body).map(Math.abs)).size, 1);
    assert.equal(front.pips.split('Z').length - 1, value);
  }
});

test('the sides form a proper die: right-handed axes, opposites add up to 7', () => {
  Object.entries(DICE_FACES).forEach(([key, { n, u, v }]) => {
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    cross.forEach((c, i) => assert.ok(Math.abs(c - n[i]) < 1e-9));
    assert.ok(DICE_FACES[7 - key].n.every((c, i) => c + n[i] === 0));
  });
});

test('the die stays inside its canvas through a whole tumble', () => {
  for (let step = 0; step <= 200; step += 1) {
    const { body, bodyStroke, faces } = projectDice(dicePose(1 + (step % 6), step / 200, [13, -11, 3]));
    assert.ok(faces.length >= 1 && faces.length <= 3);
    const reach = Math.max(...numbers(body).map(Math.abs)) + bodyStroke / 2;
    assert.ok(reach <= DICE_EXTENT);
  }
});
