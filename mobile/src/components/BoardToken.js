import React, { memo, useLayoutEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse } from 'react-native-svg';
import Pin, { PinRing, pinGradients } from './Pin';

// The token's own little canvas, in board squares. The anchor is the point
// that sits on the middle of the square.
const BOX = { width: 1.7, height: 2.05, anchorX: 0.85, anchorY: 1.35 };
const VIEW_BOX = `${-BOX.anchorX} ${-BOX.anchorY} ${BOX.width} ${BOX.height}`;
const RADIUS = 0.4;

const still = ({ x, y, scale }) => [0, 1].map((at) => ({ at, x, y, scale, lift: 0 }));
const sameSpot = (a, b) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6 && a.scale === b.scale;

// Turns keyframes into transforms. Scaling happens around the middle of the
// box, so y is corrected to keep the anchor in place.
function makeMotion(id, frames, unit, duration = 0) {
  const time = new Animated.Value(0);
  const track = (read) => time.interpolate({ inputRange: frames.map(({ at }) => at), outputRange: frames.map(read), extrapolate: 'clamp' });
  const drop = BOX.anchorY - BOX.height / 2;
  return {
    id,
    unit,
    time,
    duration,
    end: frames[frames.length - 1],
    ground: [
      { translateX: track(({ x }) => (x - BOX.anchorX) * unit) },
      { translateY: track(({ y, scale }) => (y - BOX.anchorY + (1 - scale) * drop) * unit) },
      { scale: track(({ scale }) => scale) },
    ],
    lift: [{ translateY: track(({ lift }) => -lift * unit) }],
  };
}

// The two drawings of a token. Each is a bitmap that is drawn again when its
// props change, so they only get the props that alter the picture.
const TokenBase = memo(function TokenBase({ width, height, flying, movable, fill }) {
  return (
    <Svg width={width} height={height} viewBox={VIEW_BOX}>
      {flying ? <Ellipse cx={0.04} cy={0.04} rx={0.3} ry={0.17} fill="#000000" opacity={0.3} /> : null}
      {movable ? <Circle cx={0} cy={0} r={RADIUS * 1.32} fill="none" stroke="#1B1F2A" strokeWidth={0.2} /> : null}
      {movable ? <Circle cx={0} cy={0} r={RADIUS * 1.32} fill="none" stroke="#FFFFFF" strokeWidth={0.12} /> : null}
      {flying ? null : <PinRing x={0} y={0} r={RADIUS} fill={fill} />}
    </Svg>
  );
});

const TokenPin = memo(function TokenPin({ width, height, color }) {
  return (
    <Svg width={width} height={height} viewBox={VIEW_BOX}>
      <Defs>{pinGradients(color)}</Defs>
      <Pin x={0} y={RADIUS * 0.25} r={RADIUS} color={color} />
    </Svg>
  );
});

// One token as its own view. It is drawn once; moving it only changes native
// transforms, so nothing is redrawn on the way. `move` is { id, frames,
// duration } while it travels, otherwise the token rests at (x, y).
function BoardToken({ color, tokenIndex, x, y, scale, inBase, move, flying, unit, movable, onPress, baseColor, label }) {
  const motion = useRef(null);
  const rest = { x, y, scale };
  if (move) {
    if (motion.current?.id !== move.id || motion.current.unit !== unit) motion.current = makeMotion(move.id, move.frames, unit, move.duration);
  } else if (!motion.current || motion.current.unit !== unit || !sameSpot(motion.current.end, rest)) {
    motion.current = makeMotion(null, still(rest), unit);
  }
  const { current } = motion;

  useLayoutEffect(() => {
    if (!current.duration) return undefined;
    const run = Animated.timing(current.time, { toValue: 1, duration: current.duration, easing: Easing.linear, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [current]);

  const width = BOX.width * unit;
  const height = BOX.height * unit;
  // Lower pins overlap higher ones; movable and travelling pins go on top.
  const zIndex = Math.round(y * 10) + (movable ? 500 : 0) + (flying ? 1000 : 0);

  return (
    <Animated.View
      pointerEvents={movable ? 'auto' : 'none'}
      style={{ position: 'absolute', left: 0, top: 0, width, height, zIndex, transform: current.ground }}
    >
      <Pressable
        accessible={movable}
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={!movable}
        onPress={() => onPress(tokenIndex)}
        style={{ width, height }}
      >
        <View style={{ position: 'absolute' }}>
          <TokenBase width={width} height={height} flying={flying} movable={movable} fill={inBase ? baseColor : '#FFFFFF'} />
        </View>
        <Animated.View style={{ position: 'absolute', transform: current.lift }}>
          <TokenPin width={width} height={height} color={color} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export default memo(BoardToken);
