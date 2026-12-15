import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { playerColors } from '../theme/colors';
import { CONFETTI_COLORS } from './Confetti';

export const CELEBRATION_MS = 3800;
const BURST_MS = 1000;
const SPARK_MS = 900;
const SPARKS = 14;
const STEPS = [0, 0.25, 0.5, 0.75, 1];

// A value running 0 -> 1 once. Every moving part below is read off it, so the
// whole celebration stays in step and runs on the native driver.
function useTimeline(duration) {
  const time = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const run = Animated.timing(time, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [time, duration]);
  return time;
}

// Keyframes as [progress, value] pairs, holding the first and last values.
const keyframes = (time, frames) => time.interpolate({
  inputRange: frames.map(([at]) => at),
  outputRange: frames.map(([, value]) => value),
  extrapolate: 'clamp',
});

// Sparks flying out of one point, then falling and fading. `from` and `span`
// place the burst on the timeline.
function Sparks({ time, from = 0, span = 1, x, y, reach, dot, colors, fall = 0.35 }) {
  const sparks = useMemo(() => Array.from({ length: SPARKS }, (_, index) => {
    const angle = ((index + Math.random() * 0.5) / SPARKS) * 2 * Math.PI;
    const distance = reach * (0.65 + Math.random() * 0.35);
    const out = (t) => distance * (1 - (1 - t) ** 3);
    const along = (value) => STEPS.map((t) => [from + t * span, value(t)]);
    return {
      size: dot * (0.7 + Math.random() * 0.6),
      color: colors[index % colors.length],
      translateX: keyframes(time, along((t) => Math.cos(angle) * out(t))),
      translateY: keyframes(time, along((t) => Math.sin(angle) * out(t) + fall * reach * t * t)),
      scale: keyframes(time, [[from + 0.5 * span, 1], [from + span, 0.3]]),
    };
  }), [time, from, span, reach, dot, colors, fall]);
  // Hidden until the burst starts.
  const opacity = keyframes(time, [[from, 0], [from + 0.02 * span, 1], [from + 0.6 * span, 1], [from + span, 0]]);

  return sparks.map(({ size, color, translateX, translateY, scale }, index) => (
    <Animated.View
      key={index}
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity,
        transform: [{ translateX }, { translateY }, { scale }],
      }}
    />
  ));
}

const STAR = '50,4 63,36 97,38 70,60 80,94 50,75 20,94 30,60 3,38 37,36';

// Played when a token reaches home: a ring, sparks and a star that pops up.
export const HomeBurst = memo(function HomeBurst({ x, y, unit, color }) {
  const time = useTimeline(BURST_MS);
  const colors = useMemo(() => [color, '#FFFFFF', '#FFC928'], [color]);
  const ring = unit * 4;
  const star = unit * 2;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 3000 }]}>
      <Animated.View
        style={{
          position: 'absolute',
          left: x - ring / 2,
          top: y - ring / 2,
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          borderWidth: unit * 0.16,
          borderColor: '#FFC928',
          opacity: keyframes(time, [[0, 1], [0.6, 0]]),
          transform: [{ scale: keyframes(time, [[0, 0.1], [0.3, 0.8], [0.6, 1.1]]) }],
        }}
      />
      <Sparks time={time} x={x} y={y} reach={unit * 3.2} dot={unit * 0.42} colors={colors} />
      <Animated.View
        style={{
          position: 'absolute',
          left: x - star / 2,
          top: y - star / 2,
          opacity: keyframes(time, [[0, 0], [0.08, 1], [0.7, 1], [1, 0]]),
          transform: [
            { translateY: keyframes(time, [[0, 0], [0.4, -unit * 1.4], [1, -unit * 2]]) },
            { scale: keyframes(time, [[0, 0], [0.25, 1.25], [0.4, 1]]) },
          ],
        }}
      >
        <Svg width={star} height={star} viewBox="0 0 100 100">
          <Polygon points={STAR} fill="#FFC928" stroke="#8A5600" strokeWidth={5} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </View>
  );
});

export function Crown({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="crown-gold" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFF3A6" />
          <Stop offset="0.5" stopColor="#FFC928" />
          <Stop offset="1" stopColor="#D98A00" />
        </LinearGradient>
      </Defs>
      <Path d="M14 72 L8 32 L30 50 L50 18 L70 50 L92 32 L86 72 Z" fill="url(#crown-gold)" stroke="#8A5600" strokeWidth={3.5} strokeLinejoin="round" />
      <Rect x={13} y={70} width={74} height={14} rx={4} fill="url(#crown-gold)" stroke="#8A5600" strokeWidth={3.5} />
      {[[8, 29], [50, 15], [92, 29]].map(([cx, cy]) => <Circle key={cx} cx={cx} cy={cy} r={6} fill="#FFE58A" stroke="#8A5600" strokeWidth={3} />)}
      <Circle cx={50} cy={58} r={6.5} fill="#E8202A" stroke="#7E0B12" strokeWidth={2} />
      <Circle cx={29} cy={62} r={4.5} fill="#1683B2" stroke="#06344A" strokeWidth={2} />
      <Circle cx={71} cy={62} r={4.5} fill="#1683B2" stroke="#06344A" strokeWidth={2} />
    </Svg>
  );
}

// Twelve light beams around the middle of the box.
const RAYS = Array.from({ length: 12 }, (_, index) => {
  const point = (turn) => {
    const angle = turn * (Math.PI / 6);
    return `${50 + 50 * Math.cos(angle)},${50 + 50 * Math.sin(angle)}`;
  };
  return `50,50 ${point(index - 0.22)} ${point(index + 0.22)}`;
});

const at = (ms) => ms / CELEBRATION_MS;

// The winner's moment, drawn over the board: a crown drops into their base,
// fireworks go off and their name pops up in the middle.
function WinnerCelebration({ size, inset = 0, corner, color, title }) {
  const time = useTimeline(CELEBRATION_MS);
  const unit = size / 15;
  const baseX = unit * (corner.endsWith('Left') ? 3 : 12);
  const baseY = unit * (corner.startsWith('top') ? 3 : 12);
  const crown = unit * 4.6;
  const rays = unit * 9;
  const fireworks = [
    { ms: 380, x: baseX, y: baseY },
    { ms: 950, x: unit * 4, y: unit * 5 },
    { ms: 1450, x: unit * 11, y: unit * 4 },
    { ms: 1950, x: unit * 10.5, y: unit * 11 },
    { ms: 2450, x: unit * 4.5, y: unit * 10.5 },
  ];
  const darkText = color === 'yellow';

  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: inset, top: inset, width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#050D26', opacity: keyframes(time, [[0, 0], [at(350), 0.45]]) }]} />
      <Animated.View
        style={{
          position: 'absolute',
          left: baseX - rays / 2,
          top: baseY - rays / 2,
          opacity: keyframes(time, [[at(330), 0], [at(600), 0.75]]),
          transform: [{ rotate: keyframes(time, [[0, '0deg'], [1, '150deg']]) }],
        }}
      >
        <Svg width={rays} height={rays} viewBox="0 0 100 100">
          {RAYS.map((points) => <Polygon key={points} points={points} fill="#FFE58A" />)}
        </Svg>
      </Animated.View>
      {fireworks.map(({ ms, x, y }) => (
        <Sparks key={ms} time={time} from={at(ms)} span={at(SPARK_MS)} x={x} y={y} reach={unit * 4.2} dot={unit * 0.5} colors={CONFETTI_COLORS} />
      ))}
      <Animated.View
        style={{
          position: 'absolute',
          left: baseX - crown / 2,
          top: baseY - crown / 2,
          opacity: keyframes(time, [[0, 0], [at(80), 1]]),
          transform: [
            // Drop, two bounces, rest.
            { translateY: keyframes(time, [[0, -unit * 8], [at(180), -unit * 5.5], [at(350), 0], [at(500), -unit * 1.1], [at(650), 0], [at(740), -unit * 0.35], [at(830), 0]]) },
            { scale: keyframes(time, [[at(830), 1], [at(1300), 1.12], [at(1800), 1], [at(2300), 1.12], [at(2800), 1], [at(3300), 1.12], [1, 1]]) },
          ],
        }}
      >
        <Crown size={crown} />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, styles.middle]}>
        <Animated.View
          style={[
            styles.banner,
            {
              maxWidth: size * 0.94,
              backgroundColor: playerColors[color],
              borderRadius: unit * 0.8,
              borderWidth: Math.max(3, unit * 0.16),
              paddingHorizontal: unit * 0.9,
              paddingVertical: unit * 0.45,
              opacity: keyframes(time, [[at(600), 0], [at(660), 1]]),
              transform: [{ scale: keyframes(time, [[at(600), 0.2], [at(820), 1.15], [at(950), 0.95], [at(1050), 1]]) }],
            },
          ]}
        >
          <Text style={[styles.title, { fontSize: unit * 1.35 }, darkText && styles.titleDark]} numberOfLines={1} adjustsFontSizeToFit>
            {title}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

export default memo(WinnerCelebration);

const styles = StyleSheet.create({
  middle: { alignItems: 'center', justifyContent: 'center' },
  banner: { borderColor: '#FFC928' },
  title: { color: '#FFFFFF', fontWeight: '900', letterSpacing: 1, textAlign: 'center', textShadowColor: '#0008', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 },
  titleDark: { color: '#3A2600', textShadowColor: 'transparent' },
});
