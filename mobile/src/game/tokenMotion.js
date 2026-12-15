import { tokenPoint } from './boardLayout.js';

// Where tokens stand and how they travel, in board squares (pure, no React).

const STACK_OFFSETS = {
  1: [[0, 0]],
  2: [[-0.26, 0.02], [0.26, 0.02]],
  3: [[-0.3, 0.06], [0, -0.14], [0.3, 0.06]],
  4: [[-0.26, -0.16], [0.26, -0.16], [-0.26, 0.2], [0.26, 0.2]],
};
const STACKED_SCALE = 0.75;
const SHUFFLE_MS = 160; // tokens making room for, or closing up after, another
const CURVE_STEPS = 8; // samples per hop

export function rotatePoint(x, y, turns) {
  let [px, py] = [x, y];
  for (let index = 0; index < turns; index += 1) [px, py] = [py, 15 - px];
  return [px, py];
}

// Resting place of every token for a progress map such as { 'red-0': 12 }:
// key -> { x, y, scale, inBase }. Tokens on one square shrink and spread out.
export function layoutTokens(progress, turns) {
  const groups = new Map();
  Object.entries(progress).forEach(([key, value]) => {
    const [color, index] = key.split('-');
    const point = tokenPoint(color, value, Number(index));
    if (!groups.has(point.key)) groups.set(point.key, []);
    groups.get(point.key).push({ ...point, key, inBase: point.key.startsWith('base') });
  });
  const layout = {};
  groups.forEach((group) => {
    const offsets = STACK_OFFSETS[Math.min(group.length, 4)];
    group.forEach(({ key, x, y, inBase }, index) => {
      const [rx, ry] = rotatePoint(x, y, turns);
      const [dx, dy] = offsets[index % offsets.length];
      layout[key] = { x: rx + dx, y: ry + dy, scale: group.length > 1 ? STACKED_SCALE : 1, inBase };
    });
  });
  return layout;
}

const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

// Keyframes [{ at, x, y, lift, scale }] with `at` running 0 -> 1 over the
// whole plan. The token flows from square to square at an even speed, with no
// stop in between, while each hop lifts it along an arc.
export function moveKeyframes(key, plan, from, to, turns) {
  const { segments, delay } = plan.tracks[key];
  const [color, index] = key.split('-');
  const frames = [{ ms: 0, ...from, lift: 0 }];
  if (delay) frames.push({ ms: delay, ...from, lift: 0 });
  let clock = delay;
  let start = from;
  segments.forEach((segment, segmentIndex) => {
    const last = segmentIndex === segments.length - 1;
    const point = tokenPoint(color, segment.b, Number(index));
    const [x, y] = rotatePoint(point.x, point.y, turns);
    const end = last ? to : { x, y, scale: 1 };
    // Very short steps (a long run back to base) blend into one slide.
    const steps = segment.ms < 60 ? 1 : CURVE_STEPS;
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      const along = segment.ms > 200 ? smooth(t) : t; // a single long jump eases in and out
      frames.push({
        ms: clock + segment.ms * t,
        x: mix(start.x, end.x, along),
        y: mix(start.y, end.y, along),
        scale: mix(start.scale, end.scale, along),
        lift: steps === 1 ? 0 : 4 * t * (1 - t) * segment.lift,
      });
    }
    clock += segment.ms;
    start = end;
  });
  return toTimeline(frames, plan.duration);
}

// A token that keeps its square but has to share it, or gets it back.
export function shuffleKeyframes(plan, from, to) {
  const begin = to.scale > from.scale ? 0 : Math.max(0, plan.landing - SHUFFLE_MS);
  return toTimeline([
    { ms: 0, ...from, lift: 0 },
    { ms: begin, ...from, lift: 0 },
    { ms: Math.min(begin + SHUFFLE_MS, plan.duration), ...to, lift: 0 },
  ], plan.duration);
}

function toTimeline(frames, duration) {
  const timeline = frames
    .filter((frame, index) => index === 0 || frame.ms > frames[index - 1].ms)
    .map(({ ms, x, y, scale, lift }) => ({ at: Math.min(1, ms / duration), x, y, scale, lift }));
  const last = timeline[timeline.length - 1];
  if (last.at < 1) timeline.push({ ...last, at: 1 });
  return timeline;
}
