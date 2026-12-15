import { BASE, HOME_PROGRESS } from './engine.js';

const HOP_STEP_MS = 150; // forward move: time per square
const HOP_HEIGHT = 0.55; // in board squares
const RETREAT_STEP_MS = 60; // captured token running backwards
const RETREAT_MAX_MS = 1300; // cap for long retreats
const RETREAT_HEIGHT = 0.2;
const BASE_JUMP_MS = 340; // final leap from the start square into the base
const BASE_JUMP_HEIGHT = 1.4;
const CAPTURE_PAUSE_MS = 120; // beat between the attacker landing and the retreat

export const progressMap = (game) => {
  const map = {};
  game.players.forEach((player) => player.tokens.forEach((token, index) => {
    map[`${player.color}-${index}`] = token.progress;
  }));
  return map;
};

const range = (from, to) => {
  const step = from <= to ? 1 : -1;
  return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * step);
};

const toSegments = (path, ms, lift) => path.slice(1).map((b, i) => ({ a: path[i], b, ms, lift }));
const totalMs = (segments) => segments.reduce((sum, segment) => sum + segment.ms, 0);

// Turns one state change into an animation: forward hops first, then any
// token sent back to base (captured) runs backwards to its
// start square and leaps into its base.
export function planAnimation(prev, next) {
  const tracks = {};
  const sounds = [];
  let forwardEnd = 0;

  for (const key of Object.keys(next)) {
    const from = prev[key];
    const to = next[key];
    if (from === undefined || to <= from) continue;
    const segments = toSegments(from === BASE ? [BASE, 0] : range(from, to), HOP_STEP_MS, HOP_HEIGHT);
    tracks[key] = { delay: 0, segments };
    segments.forEach((_, i) => sounds.push({ at: i * HOP_STEP_MS, name: 'hop' }));
    forwardEnd = Math.max(forwardEnd, totalMs(segments));
    if (to === HOME_PROGRESS) sounds.push({ at: totalMs(segments), name: 'home', color: key.split('-')[0] });
  }

  let end = forwardEnd;
  const retreatDelay = forwardEnd + (forwardEnd ? CAPTURE_PAUSE_MS : 0);
  let retreating = false;
  for (const key of Object.keys(next)) {
    const from = prev[key];
    if (from === undefined || from === BASE || next[key] !== BASE) continue;
    retreating = true;
    const stepMs = Math.min(RETREAT_STEP_MS, RETREAT_MAX_MS / Math.max(1, from));
    const segments = [
      ...toSegments(range(from, 0), stepMs, RETREAT_HEIGHT),
      { a: 0, b: BASE, ms: BASE_JUMP_MS, lift: BASE_JUMP_HEIGHT },
    ];
    tracks[key] = { delay: retreatDelay, segments };
    end = Math.max(end, retreatDelay + totalMs(segments));
  }
  if (retreating) sounds.push({ at: retreatDelay, name: 'capture' });

  return end > 0 ? { tracks, sounds, prev, next, landing: forwardEnd || end, duration: end } : null;
}
