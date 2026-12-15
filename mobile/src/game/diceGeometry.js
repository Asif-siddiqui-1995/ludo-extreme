// Pure geometry for the 3D dice: turns an orientation into 2D SVG paths.
// Space is right-handed with y up and the viewer on +z; one unit is half the
// width of the die. Projection is orthographic.

const ROUNDING = 0.3; // edge radius
const FACE_HALF = 0.8; // flat part of a side
const FACE_CORNER = 0.28;
const PIP_SPREAD = 0.45;
const PIP_RADIUS = 0.165;
const LIGHT = normalize([-0.3, 0.65, 0.9]);
const SHADOW_RGB = [158, 146, 122];
const LIT_RGB = [255, 253, 246];

// Half the side of the square that always contains the die, at any angle.
export const DICE_EXTENT = 1.55;

// Opposite sides add up to 7. u and v span the side and u x v = n.
export const DICE_FACES = {
  1: { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  2: { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  3: { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  4: { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  5: { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  6: { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
};

const PIPS = {
  1: [[0, 0]],
  2: [[-1, 1], [1, -1]],
  3: [[-1, 1], [0, 0], [1, -1]],
  4: [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]],
  6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]],
};

function normalize(v) {
  const length = Math.hypot(...v);
  return v.map((c) => c / length);
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const apply = (m, v) => m.map((row) => dot(row, v));
const multiply = (a, b) => a.map((row) => [0, 1, 2].map((c) => row[0] * b[0][c] + row[1] * b[1][c] + row[2] * b[2][c]));
const chain = (...matrices) => matrices.reduce(multiply);

const rotX = (t) => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]];
const rotY = (t) => [[Math.cos(t), 0, Math.sin(t)], [0, 1, 0], [-Math.sin(t), 0, Math.cos(t)]];
const rotZ = (t) => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]];

// The die is seen from straight above, so once settled only the rolled number
// is visible and the die sits square on the screen.
// Orientation at `progress` (0 = just thrown, 1 = settled on `value`).
// `spin` holds the turns, in radians, still to make about x, y and z.
export function dicePose(value, progress = 1, spin = [0, 0, 0]) {
  const face = DICE_FACES[value];
  const left = 1 - progress;
  return chain(rotZ(spin[2] * left), rotX(spin[0] * left), rotY(spin[1] * left), [face.u, face.v, face.n]);
}

const toPath = (points) => `M${points.map(([x, y]) => `${x.toFixed(3)} ${(-y).toFixed(3)}`).join('L')}Z`;

function convexHull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const out = [];
    list.forEach((p) => {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    });
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

function circle(cx, cy, r, steps = 14) {
  return Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * 2 * Math.PI;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  });
}

const FACE_OUTLINE = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], corner) => (
  Array.from({ length: 6 }, (_, i) => {
    const t = (corner + i / 5) * (Math.PI / 2);
    const inner = FACE_HALF - FACE_CORNER;
    return [sx * inner + FACE_CORNER * Math.cos(t), sy * inner + FACE_CORNER * Math.sin(t)];
  })
));

const CORNERS = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => (
  [x, y, z].map((c) => c * (1 - ROUNDING))
))));

// The body is a hull drawn with a thick round stroke, which is exactly the
// outline of a cube with rounded edges. Only sides facing the viewer follow.
export function projectDice(pose) {
  const faces = Object.entries(DICE_FACES).flatMap(([key, { n, u, v }]) => {
    const normal = apply(pose, n);
    if (normal[2] < 0.02) return [];
    const U = apply(pose, u);
    const V = apply(pose, v);
    const place = ([a, b]) => [normal[0] + a * U[0] + b * V[0], normal[1] + a * U[1] + b * V[1]];
    const pips = PIPS[key].map(([x, y]) => circle(x * PIP_SPREAD, y * PIP_SPREAD, PIP_RADIUS).map(place));
    const lit = Math.max(0, dot(normal, LIGHT));
    const rgb = SHADOW_RGB.map((dark, i) => Math.round(dark + (LIT_RGB[i] - dark) * Math.min(1, 0.25 + lit * 0.9)));
    return [{
      value: Number(key),
      facing: normal[2],
      fill: `rgb(${rgb.join(',')})`,
      outline: toPath(FACE_OUTLINE.map(place)),
      pips: pips.map(toPath).join(''),
      // Light caught by the lower right lip of each recessed pip.
      pipLips: pips.map((pip) => toPath(pip.map(([x, y]) => [x + 0.03, y - 0.04]))).join(''),
    }];
  });
  return {
    body: toPath(convexHull(CORNERS.map((corner) => apply(pose, corner)))),
    bodyStroke: ROUNDING * 2,
    faces,
  };
}
