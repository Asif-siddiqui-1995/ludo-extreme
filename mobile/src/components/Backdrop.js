import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export const WAVE_HEIGHT = 58;

// Slanted rounded bars as [side, offset, top as a share of the height, length, color].
const BARS = [
  ['left', -44, 0.275, 124, '#FBEBDD'], ['left', -62, 0.335, 132, '#FBEFE4'],
  ['right', -26, 0.465, 74, '#DFE6FB'], ['right', -42, 0.5, 92, '#DFE6FB'],
];

// Still, pale shapes behind every screen. Small separate pictures instead
// of one the size of the screen, to save memory.
function Backdrop({ width, height, s, bottomInset = 0 }) {
  const radius = 71 * s;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
      {BARS.map(([side, offset, top, length, color]) => (
        <View
          key={top}
          style={{
            position: 'absolute',
            [side]: offset * s,
            top: top * height,
            width: length * s,
            height: 14 * s,
            borderRadius: 7 * s,
            backgroundColor: color,
            transform: [{ rotate: '-45deg' }],
          }}
        />
      ))}
      <Svg width={146 * s} height={116 * s} viewBox="0 0 146 116" style={styles.topLeft}>
        <Defs>
          <LinearGradient id="page-sun" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={110} y2={100}>
            <Stop offset="0" stopColor="#FFE0A8" />
            <Stop offset="1" stopColor="#FDDCC0" />
          </LinearGradient>
        </Defs>
        <Circle cx={-20} cy={-60} r={175} fill="url(#page-sun)" />
      </Svg>
      <Svg width={48 * s} height={2 * radius} viewBox="0 0 48 142" style={{ position: 'absolute', right: 0, top: height * 0.24 - radius }}>
        <Defs>
          <LinearGradient id="page-sky" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={142}>
            <Stop offset="0" stopColor="#D5E8FE" />
            <Stop offset="1" stopColor="#C4DFFD" />
          </LinearGradient>
        </Defs>
        <Circle cx={71} cy={71} r={71} fill="url(#page-sky)" />
      </Svg>
      <Svg width={width} height={WAVE_HEIGHT * s + bottomInset} viewBox="0 0 390 58" preserveAspectRatio="none" style={styles.bottom}>
        <Defs>
          <LinearGradient id="page-wave-left" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#B3B2FB" />
            <Stop offset="1" stopColor="#C6CDFD" />
          </LinearGradient>
          <LinearGradient id="page-wave-right" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#CFE3FE" />
            <Stop offset="1" stopColor="#B7D6FC" />
          </LinearGradient>
        </Defs>
        <Path d="M110 44 C170 32 230 18 290 26 L390 58 H110 Z" fill="#DCE9FD" />
        <Path d="M0 4 C70 0 120 48 230 58 H0 Z" fill="url(#page-wave-left)" />
        <Path d="M120 58 C230 58 270 2 390 4 V58 Z" fill="url(#page-wave-right)" />
      </Svg>
    </View>
  );
}

export default memo(Backdrop);

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  topLeft: { position: 'absolute', left: 0, top: 0 },
  bottom: { position: 'absolute', left: 0, bottom: 0 },
});
