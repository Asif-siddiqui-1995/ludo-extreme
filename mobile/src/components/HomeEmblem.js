import React, { useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import Dice3D from './Dice3D';
import useFocusedLoop from './useFocusedLoop';
import Pin, { PinRing, pinGradients } from './Pin';
import { BOARD_COLORS } from './LudoBoard';

// The scene is laid out on a 200 x 150 grid. The flat 100 x 100 board is
// turned 45 degrees and squashed to look like it lies on a table.
const SCENE = { width: 200, height: 150 };
const SPREAD = 0.86;
const SQUASH = 0.5;
const CENTRE = { x: 100, y: 88 };
const THICKNESS = 10;
const project = (x, y) => [CENTRE.x + (x - y) * SPREAD, CENTRE.y + (x + y - 100) * SQUASH];
const BOARD_MATRIX = `matrix(${SPREAD} ${SQUASH} ${-SPREAD} ${SQUASH} ${CENTRE.x} ${CENTRE.y - 100 * SQUASH})`;

// One pin per base, back to front.
const PINS = [
  { color: 'red', x: 22, y: 22 },
  { color: 'green', x: 78, y: 22 },
  { color: 'blue', x: 22, y: 78 },
  { color: 'yellow', x: 78, y: 78 },
];
const PIN_R = 9;
// Fixed angles (radians about x, y, z) that show three sides of each die.
const DIE_TILT_RIGHT = [0.62, -0.6, 0.1];
const DIE_TILT_LEFT = [0.6, 0.62, -0.12];

function FlatBoard() {
  const bases = [['red', 4, 4], ['green', 60, 4], ['yellow', 60, 60], ['blue', 4, 60]];
  const step = 20 / 3;
  const lanes = [
    ['green', 40 + step, 10, step, 30], ['yellow', 60, 40 + step, 30, step],
    ['blue', 40 + step, 60, step, 30], ['red', 10, 40 + step, 30, step],
  ];
  // Grid lines of the cross, six squares along each arm.
  const grid = [];
  for (let i = 0; i <= 6; i += 1) {
    const near = 4 + i * 6;
    const far = 60 + i * 6;
    grid.push(`M40 ${near} H60 M40 ${far} H60 M${near} 40 V60 M${far} 40 V60`);
  }
  [40 + step, 40 + 2 * step].forEach((at) => grid.push(`M${at} 4 V40 M${at} 60 V96 M4 ${at} H40 M60 ${at} H96`));
  return (
    <G>
      <Rect x={0} y={0} width={100} height={100} rx={1} fill="#FFC928" stroke="#8A5600" strokeWidth={1} />
      <Rect x={4} y={4} width={92} height={92} fill="#FFFFFF" />
      {lanes.map(([color, x, y, w, h]) => <Rect key={color} x={x} y={y} width={w} height={h} fill={BOARD_COLORS[color]} />)}
      <Path d={grid.join(' ')} stroke="#8E949B" strokeWidth={0.5} fill="none" />
      {bases.map(([color, x, y]) => (
        <G key={color}>
          <Rect x={x} y={y} width={36} height={36} fill={BOARD_COLORS[color]} />
          <Rect x={x + 6} y={y + 6} width={24} height={24} rx={2} fill="#FFFFFF" />
        </G>
      ))}
      <Polygon points="40,40 60,40 50,50" fill={BOARD_COLORS.green} />
      <Polygon points="60,40 60,60 50,50" fill={BOARD_COLORS.yellow} />
      <Polygon points="60,60 40,60 50,50" fill={BOARD_COLORS.blue} />
      <Polygon points="40,60 40,40 50,50" fill={BOARD_COLORS.red} />
      {PINS.map(({ color, x, y }) => <PinRing key={color} x={x} y={y} r={8} fill={BOARD_COLORS[color]} />)}
      <Circle cx={50} cy={50} r={2.4} fill="#FFFFFF" />
    </G>
  );
}

const points = (...list) => list.map(([x, y]) => `${x},${y}`).join(' ');

// The board on a table with a pin in each base hopping in turn, and two dice.
// `size` is the width; the height is three quarters of it.
export default function HomeEmblem({ size }) {
  const hop = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useFocusedLoop(() => {
    hop.setValue(0); // a loop repeats from wherever it was started
    const hopping = Animated.loop(Animated.timing(hop, { toValue: 1, duration: 3600, easing: Easing.linear, useNativeDriver: true }));
    const floating = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    return [hopping, floating];
  });

  const unit = size / SCENE.width;
  const height = SCENE.height * unit;
  const left = project(0, 100);
  const front = project(100, 100);
  const right = project(100, 0);
  const down = ([x, y]) => [x, y + THICKNESS];
  const pinWidth = 3 * PIN_R * unit;
  const pinHeight = 3.7 * PIN_R * unit;
  const between = (from, to) => float.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

  return (
    <View style={{ width: size, height }}>
      <Svg width={size} height={height} viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}>
        <Defs>
          <RadialGradient id="table-shadow" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor="#020A24" stopOpacity={0.75} />
            <Stop offset="0.7" stopColor="#020A24" stopOpacity={0.4} />
            <Stop offset="1" stopColor="#020A24" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={100} cy={102} rx={100} ry={48} fill="url(#table-shadow)" />
        <Polygon points={points(left, front, down(front), down(left))} fill="#B87400" stroke="#8A5600" strokeWidth={1} strokeLinejoin="round" />
        <Polygon points={points(front, right, down(right), down(front))} fill="#8F5600" stroke="#6B3F00" strokeWidth={1} strokeLinejoin="round" />
        <G transform={BOARD_MATRIX}><FlatBoard /></G>
      </Svg>
      {PINS.map(({ color, x, y }, index) => {
        const [px, py] = project(x, y);
        const start = index * 0.16;
        const lift = hop.interpolate({
          inputRange: [start, start + 0.05, start + 0.1, start + 0.125, start + 0.15],
          outputRange: [0, -14 * unit, 0, -3 * unit, 0],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={color}
            style={{ position: 'absolute', left: px * unit - pinWidth / 2, top: py * unit - pinHeight * (3.3 / 3.7), transform: [{ translateY: lift }] }}
          >
            <Svg width={pinWidth} height={pinHeight} viewBox="-1.5 -3.3 3 3.7">
              <Defs>{pinGradients(color)}</Defs>
              <Pin x={0} y={0} r={1} color={color} />
            </Svg>
          </Animated.View>
        );
      })}
      <Animated.View style={{ position: 'absolute', left: 150 * unit, top: 94 * unit, transform: [{ translateY: between(0, -7 * unit) }, { rotate: between('-8deg', '10deg') }] }}>
        <Dice3D size={50 * unit} value={6} progress={0} spin={DIE_TILT_RIGHT} />
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: 4 * unit, top: 100 * unit, transform: [{ translateY: between(-6 * unit, 0) }, { rotate: between('10deg', '-8deg') }] }}>
        <Dice3D size={42 * unit} value={5} progress={0} spin={DIE_TILT_LEFT} />
      </Animated.View>
    </View>
  );
}
