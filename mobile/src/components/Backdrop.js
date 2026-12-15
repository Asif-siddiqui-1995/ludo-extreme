import React, { memo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import useFocusedLoop from './useFocusedLoop';

// Every Svg is kept in memory as a bitmap of its own size. The stage and the rays
// are soft and larger than the screen, so they are drawn at half size and
// stretched, which takes a quarter of the memory.
const SOFT = 2;

const RAY_COUNT = 14;
const RAYS = Array.from({ length: RAY_COUNT }, (_, index) => {
  const point = (turn) => {
    const angle = (turn * 2 * Math.PI) / RAY_COUNT;
    return `${50 + 50 * Math.cos(angle)},${50 + 50 * Math.sin(angle)}`;
  };
  return `50,50 ${point(index - 0.24)} ${point(index + 0.24)}`;
});

// Sparkles as [x, y, size, phase], positions as a share of the screen.
const SPARKLES = [
  [0.08, 0.16, 16, 0], [0.9, 0.13, 20, 0.35], [0.15, 0.35, 12, 0.6], [0.94, 0.33, 14, 0.15],
  [0.05, 0.52, 18, 0.45], [0.88, 0.49, 12, 0.75], [0.5, 0.1, 11, 0.5],
];
const SPARKLE = 'M50 0 Q54 46 100 50 Q54 54 50 100 Q46 54 0 50 Q46 46 50 0 Z';

// Spotlit stage behind every screen: light rays turning slowly around
// `focusY`, darker edges and twinkling sparkles. `still` stops all movement,
// for screens where the player needs to concentrate.
function Backdrop({ width, height, focusY, still = false }) {
  const turn = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;

  useFocusedLoop(() => [[turn, 60000], [twinkle, 4200]].map(([value, duration]) => {
    value.setValue(0); // a loop repeats from wherever it was started
    return Animated.loop(Animated.timing(value, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
  }), !still);

  const rays = Math.max(width * 1.9, height * 0.95);
  const raysDrawn = rays / SOFT;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
      <View style={{ position: 'absolute', left: (width - width / SOFT) / 2, top: (height - height / SOFT) / 2, transform: [{ scale: SOFT }] }}>
        <Svg width={width / SOFT} height={height / SOFT} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="stage" gradientUnits="userSpaceOnUse" cx={width / 2} cy={focusY} r={height * 0.68}>
              <Stop offset="0" stopColor="#4FA3FF" />
              <Stop offset="0.4" stopColor="#2360CF" />
              <Stop offset="1" stopColor="#0A1C57" />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#stage)" />
        </Svg>
      </View>
      <Animated.View
        style={{
          position: 'absolute',
          left: (width - raysDrawn) / 2,
          top: focusY - raysDrawn / 2,
          transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }, { scale: SOFT }],
        }}
      >
        <Svg width={raysDrawn} height={raysDrawn} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="ray" gradientUnits="userSpaceOnUse" cx={50} cy={50} r={50}>
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.42} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {RAYS.map((points) => <Polygon key={points} points={points} fill="url(#ray)" />)}
        </Svg>
      </Animated.View>
      {still ? null : SPARKLES.map(([x, y, size, phase]) => {
        const peak = 0.1 + phase;
        const glow = twinkle.interpolate({ inputRange: [peak - 0.1, peak, peak + 0.1], outputRange: [0.15, 1, 0.15], extrapolate: 'clamp' });
        return (
          <Animated.View key={`${x}-${y}`} style={{ position: 'absolute', left: x * width - size / 2, top: y * height - size / 2, opacity: glow, transform: [{ scale: glow }] }}>
            <Svg width={size} height={size} viewBox="0 0 100 100"><Path d={SPARKLE} fill="#FFF6CF" /></Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}

export default memo(Backdrop);

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
