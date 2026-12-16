import React, { memo, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import useFocusedLoop from '../useFocusedLoop';

// Drawn on a 680 x 410 grid. The flat 100 x 100 board is turned 45 degrees and
// squashed, so it looks like it lies on a table.
const SCENE = { width: 680, height: 410 };
const TOP = { x: 340, y: 50 };
const ACROSS = 3.06;
const DOWN = 1.53;
const THICKNESS = 38;
const project = (x, y) => [TOP.x + (x - y) * ACROSS, TOP.y + (x + y) * DOWN];
const BOARD_MATRIX = `matrix(${ACROSS} ${DOWN} ${-ACROSS} ${DOWN} ${TOP.x} ${TOP.y})`;

// [light, main, dark]
const SHADES = {
  red: ['#FF6A5E', '#F5392F', '#C4201B'],
  green: ['#4BDB74', '#22C050', '#0B8A34'],
  yellow: ['#FFE15A', '#FFD233', '#E58F06'],
  blue: ['#5AAEFF', '#2388F8', '#0A5AC4'],
};
const BASE = 37; // side of a colored corner
const FAR = 100 - BASE;
const ROUND = 5; // radius of the board's corners
const BASES = [['red', 0, 0], ['green', FAR, 0], ['blue', 0, FAR], ['yellow', FAR, FAR]]; // back to front

// A base with the corner that is also a corner of the board rounded.
function basePath(x, y) {
  const right = x + BASE;
  const bottom = y + BASE;
  const at = (cx, cy) => (cx % 100 === 0 && cy % 100 === 0 ? ROUND : 0);
  const [a, b, c, d] = [at(x, y), at(right, y), at(right, bottom), at(x, bottom)];
  return `M${x + a} ${y} H${right - b} Q${right} ${y} ${right} ${y + b} V${bottom - c} Q${right} ${bottom} ${right - c} ${bottom}`
    + ` H${x + d} Q${x} ${bottom} ${x} ${bottom - d} V${y + a} Q${x} ${y} ${x + a} ${y} Z`;
}

// Points along a rounded corner.
const bend = (x0, y0, cx, cy, x1, y1) => Array.from({ length: 9 }, (_, i) => {
  const t = i / 8;
  const mix = (p, q, r) => (1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r;
  return [mix(x0, cx, x1), mix(y0, cy, y1)];
});
const LEFT = bend(0, 100 - ROUND, 0, 100, ROUND, 100);
const FRONT = bend(100 - ROUND, 100, 100, 100, 100, 100 - ROUND);
const RIGHT = bend(100, ROUND, 100, 0, 100 - ROUND, 0);

// The visible thickness of the board, from its left corner along the front to
// its right corner, in pieces of one color.
const SIDES = [
  ['#0F66D0', [...LEFT.slice(4), [BASE, 100]]],
  ['#CDD3DF', [[BASE, 100], [FAR, 100]]],
  ['#F0A010', [[FAR, 100], ...FRONT.slice(0, 5)]],
  ['#DD8A05', [...FRONT.slice(4), [100, FAR]]],
  ['#BAC1D0', [[100, FAR], [100, BASE]]],
  ['#0C8F38', [[100, BASE], ...RIGHT.slice(0, 5)]],
].map(([fill, edge]) => {
  const top = edge.map(([x, y]) => project(x, y));
  const low = top.map(([x, y]) => [x, y + THICKNESS]).reverse();
  return [fill, [...top, ...low].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')];
});

// Lines between the squares of the white lanes.
const GRID = [
  ...[1, 2].map((i) => BASE + (i * (FAR - BASE)) / 3)
    .map((at) => `M${at} 0 V${BASE} M${at} ${FAR} V100 M0 ${at} H${BASE} M${FAR} ${at} H100`),
  ...[1, 2, 3, 4, 5].map((i) => (i * BASE) / 6)
    .map((at) => `M${BASE} ${at} H${FAR} M${BASE} ${FAR + at} H${FAR} M${at} ${BASE} V${FAR} M${FAR + at} ${BASE} V${FAR}`),
].join(' ');

const Board = memo(function Board({ width, height }) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}>
      <Defs>
        <RadialGradient id="board-shadow" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#6B5B4A" stopOpacity={0.34} />
          <Stop offset="0.65" stopColor="#6B5B4A" stopOpacity={0.16} />
          <Stop offset="1" stopColor="#6B5B4A" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={340} cy={256} rx={340} ry={154} fill="url(#board-shadow)" />
      {SIDES.map(([fill, points]) => <Polygon key={fill} points={points} fill={fill} stroke={fill} strokeWidth={0.8} />)}
      <G transform={BOARD_MATRIX}>
        <Rect x={0.3} y={0.3} width={99.4} height={99.4} rx={ROUND} fill="#FFFFFF" />
        <Path d={GRID} stroke="#CDD2DC" strokeWidth={0.5} fill="none" />
        {BASES.map(([color, x, y]) => (
          <G key={color}>
            <Path d={basePath(x, y)} fill={SHADES[color][1]} />
            <Rect x={x + 8.5} y={y + 8.5} width={BASE - 17} height={BASE - 17} rx={1.2} fill="#FFFFFF" />
            <Circle cx={x + BASE / 2} cy={y + BASE / 2} r={8.6} fill={SHADES[color][2]} opacity={0.3} />
          </G>
        ))}
        <Polygon points={`${BASE},${BASE} ${FAR},${BASE} 50,50`} fill={SHADES.green[1]} />
        <Polygon points={`${FAR},${BASE} ${FAR},${FAR} 50,50`} fill={SHADES.yellow[1]} />
        <Polygon points={`${FAR},${FAR} ${BASE},${FAR} 50,50`} fill={SHADES.blue[1]} />
        <Polygon points={`${BASE},${FAR} ${BASE},${BASE} 50,50`} fill={SHADES.red[1]} />
      </G>
    </Svg>
  );
});

// A classic pawn standing on (0, 0).
const PAWN = { width: 80, height: 114, baseY: 98 };
const Pawn = memo(function Pawn({ color, u }) {
  const [light, main, dark] = SHADES[color];
  return (
    <Svg width={PAWN.width * u} height={PAWN.height * u} viewBox={`${-PAWN.width / 2} ${-PAWN.baseY} ${PAWN.width} ${PAWN.height}`}>
      <Defs>
        <LinearGradient id={`pawn-${color}`} gradientUnits="userSpaceOnUse" x1={-34} y1={0} x2={36} y2={0}>
          <Stop offset="0" stopColor={main} />
          <Stop offset="0.35" stopColor={light} />
          <Stop offset="1" stopColor={dark} />
        </LinearGradient>
        <RadialGradient id={`pawn-head-${color}`} gradientUnits="userSpaceOnUse" cx={-9} cy={-76} r={42}>
          <Stop offset="0" stopColor={light} />
          <Stop offset="0.5" stopColor={main} />
          <Stop offset="1" stopColor={dark} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={0} cy={1} rx={35} ry={14} fill={dark} />
      <Path d="M-14 -50 C-15 -28 -35 -20 -35 -4 A35 14 0 0 0 35 -4 C35 -20 15 -28 14 -50 Z" fill={`url(#pawn-${color})`} />
      <Circle cx={0} cy={-68} r={28} fill={`url(#pawn-head-${color})`} />
      <Ellipse cx={-10} cy={-80} rx={7} ry={4.5} fill="#FFFFFF" opacity={0.45} transform="rotate(-35 -10 -80)" />
    </Svg>
  );
});

// A white die seen from above one corner. Each side is laid out on a flat
// 100 x 100 square and slanted into place.
const PIPS = {
  2: [[28, 50], [72, 50]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[28, 22], [28, 50], [28, 78], [72, 22], [72, 50], [72, 78]],
};
const Die = memo(function Die({ size, top, left, right }) {
  const faces = [
    ['#FFFFFF', 'matrix(0.5 0.27 -0.5 0.27 0 -57)', top],
    ['#F1F3F8', 'matrix(0.5 0.27 0 0.6 -50 -30)', left],
    ['#DCE0EA', 'matrix(0.5 -0.27 0 0.6 0 -3)', right],
  ];
  return (
    <Svg width={size} height={size * 1.08} viewBox="-65 -67 130 140">
      <Defs>
        <RadialGradient id="die-shadow" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#4A4F63" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#4A4F63" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={0} cy={42} rx={64} ry={30} fill="url(#die-shadow)" />
      <Polygon points="0,-57 50,-30 50,30 0,57 -50,30 -50,-30" fill="#EDF0F6" stroke="#EDF0F6" strokeWidth={13} strokeLinejoin="round" />
      {faces.map(([fill, matrix, value]) => (
        <G key={fill} transform={matrix}>
          <Rect x={0} y={0} width={100} height={100} fill={fill} stroke={fill} strokeWidth={11} strokeLinejoin="round" />
          {PIPS[value].map(([x, y]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={10.5} fill="#171C2B" />)}
        </G>
      ))}
    </Svg>
  );
});

// The board with a pawn in each corner, hopping in turn, and two dice.
// `size` is the width.
export default function HomeBoard({ size }) {
  const hop = useRef(new Animated.Value(0)).current;
  useFocusedLoop(() => {
    hop.setValue(0); // a loop repeats from wherever it was started
    return [Animated.loop(Animated.timing(hop, { toValue: 1, duration: 4200, easing: Easing.linear, useNativeDriver: true }))];
  });

  const u = size / SCENE.width;
  const height = SCENE.height * u;
  return (
    <View style={{ width: size, height }}>
      <Board width={size} height={height} />
      {BASES.map(([color, x, y], index) => {
        const [px, py] = project(x + BASE / 2, y + BASE / 2);
        const start = index * 0.15;
        const lift = hop.interpolate({
          inputRange: [start, start + 0.045, start + 0.09, start + 0.11, start + 0.13],
          outputRange: [0, -26 * u, 0, -6 * u, 0],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={color}
            style={{ position: 'absolute', left: (px - PAWN.width / 2) * u, top: (py - PAWN.baseY + 4) * u, transform: [{ translateY: lift }] }}
          >
            <Pawn color={color} u={u} />
          </Animated.View>
        );
      })}
      <View style={{ position: 'absolute', left: 10 * u, top: 232 * u }}><Die size={146 * u} top={2} left={3} right={4} /></View>
      <View style={{ position: 'absolute', right: 10 * u, top: 232 * u }}><Die size={146 * u} top={5} left={3} right={6} /></View>
    </View>
  );
}
