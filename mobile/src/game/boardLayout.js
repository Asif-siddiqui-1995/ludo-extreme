import { BASE, HOME_PROGRESS, LAST_TRACK_PROGRESS, START_INDEX, absolutePosition } from './engine.js';

// 15x15 grid, [column, row]. Index 0 is red's start square; the path runs clockwise.
export const TRACK = [
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0],
  [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7],
  [14, 8], [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14],
  [6, 14], [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7],
  [0, 6],
];

export const HOME_COLUMNS = {
  red: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  green: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  yellow: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  blue: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
};

export const BASE_ORIGINS = { red: [0, 0], green: [9, 0], yellow: [9, 9], blue: [0, 9] };
// The white yard inside each 6x6 base runs from 0.82 to 5.18. The four
// spots (radius BASE_SPOT_RADIUS) are spaced evenly inside it, centred on 3.
export const BASE_INSET = 0.82;
export const BASE_SPOT_RADIUS = 0.6;
const SPOT_NEAR = 3 - 0.927;
const SPOT_FAR = 3 + 0.927;
export const BASE_SPOTS = [[SPOT_NEAR, SPOT_NEAR], [SPOT_FAR, SPOT_NEAR], [SPOT_NEAR, SPOT_FAR], [SPOT_FAR, SPOT_FAR]];
const HOME_SPOTS = { red: [6.55, 7.5], green: [7.5, 6.55], yellow: [8.45, 7.5], blue: [7.5, 8.45] };

export const START_CELLS = Object.fromEntries(
  Object.entries(START_INDEX).map(([color, index]) => [color, TRACK[index]]),
);

// Centre point (in grid units) of a token, before stacking offsets.
export function tokenPoint(color, progress, tokenIndex) {
  if (progress === BASE) {
    const [ox, oy] = BASE_ORIGINS[color];
    const [sx, sy] = BASE_SPOTS[tokenIndex];
    return { x: ox + sx, y: oy + sy, key: `base-${color}-${tokenIndex}` };
  }
  if (progress === HOME_PROGRESS) {
    const [x, y] = HOME_SPOTS[color];
    return { x, y, key: `home-${color}` };
  }
  if (progress > LAST_TRACK_PROGRESS) {
    const [c, r] = HOME_COLUMNS[color][progress - LAST_TRACK_PROGRESS - 1];
    return { x: c + 0.5, y: r + 0.5, key: `${c},${r}` };
  }
  const [c, r] = TRACK[absolutePosition(color, progress)];
  return { x: c + 0.5, y: r + 0.5, key: `${c},${r}` };
}
