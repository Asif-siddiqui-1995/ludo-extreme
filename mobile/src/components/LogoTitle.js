import React, { useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import useFocusedLoop from './useFocusedLoop';

const WIDTH = 334;
const HEIGHT = 156;
const RIBBON = { x: 60, y: 100, width: 214, height: 40 };

// Letters are drawn as thick strokes, so they look the same on every phone.
const LETTERS = [
  { d: 'M32 22 V80 H66', colors: ['#FF7A70', '#E8202A', '#A80E17'] },
  { d: 'M100 22 V56 A22 24 0 0 0 144 56 V22', colors: ['#6BEB8F', '#12A84B', '#046B2C'] },
  { d: 'M180 22 V80 H190 A29 29 0 0 0 190 22 Z', colors: ['#FFF38A', '#FFC400', '#DB8A00'] },
  { d: 'M276 22 A27 29 0 1 0 276 80 A27 29 0 1 0 276 22 Z', colors: ['#7FD4FF', '#1E8FE8', '#0B559E'] },
];
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

// "LUDO" in fat toy letters over a red "EXTREME" ribbon with a sweeping shine.
export default function LogoTitle({ s = 1 }) {
  const shine = useRef(new Animated.Value(0)).current;
  useFocusedLoop(() => {
    shine.setValue(0);
    return [Animated.loop(Animated.sequence([
      Animated.delay(1600),
      Animated.timing(shine, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(shine, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]))];
  });
  const shineX = shine.interpolate({ inputRange: [0, 1], outputRange: [-60 * s, (RIBBON.width + 20) * s] });

  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Ludo Extreme" style={{ width: WIDTH * s, height: HEIGHT * s }}>
      <Svg width={WIDTH * s} height={HEIGHT * s} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Defs>
          {LETTERS.map(({ colors: [top, middle, bottom] }, index) => (
            <LinearGradient key={middle} id={`logo-${index}`} gradientUnits="userSpaceOnUse" x1={0} y1={10} x2={0} y2={94}>
              <Stop offset="0" stopColor={top} />
              <Stop offset="0.5" stopColor={middle} />
              <Stop offset="1" stopColor={bottom} />
            </LinearGradient>
          ))}
          <LinearGradient id="logo-ribbon" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FF4B52" />
            <Stop offset="1" stopColor="#B50D18" />
          </LinearGradient>
        </Defs>
        {/* Depth, white rim, color, then a highlight along the top left. */}
        <G transform="translate(0 9)">
          {LETTERS.map(({ d }) => <Path key={d} d={d} {...line} stroke="#071638" strokeWidth={42} />)}
        </G>
        {LETTERS.map(({ d }) => <Path key={d} d={d} {...line} stroke="#071638" strokeWidth={42} />)}
        {LETTERS.map(({ d }) => <Path key={d} d={d} {...line} stroke="#FFFFFF" strokeWidth={35} />)}
        {LETTERS.map(({ d }, index) => <Path key={d} d={d} {...line} stroke={`url(#logo-${index})`} strokeWidth={25} />)}
        <G transform="translate(-4 -5)">
          {LETTERS.map(({ d }) => <Path key={d} d={d} {...line} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={4} />)}
        </G>
        {/* Ribbon tails, folds and front. */}
        <Path d="M22 112 H84 V152 H22 L36 132 Z M312 112 H250 V152 H312 L298 132 Z" fill="#8E0912" stroke="#071638" strokeWidth={3} strokeLinejoin="round" />
        <Path d="M61 140 L84 152 V140 Z M273 140 L250 152 V140 Z" fill="#4E0409" />
        <Path d={`M${RIBBON.x} ${RIBBON.y} h${RIBBON.width} v${RIBBON.height} h${-RIBBON.width} Z`} fill="url(#logo-ribbon)" stroke="#FFC928" strokeWidth={4} strokeLinejoin="round" />
      </Svg>
      <View style={[styles.ribbon, { left: (RIBBON.x + 2) * s, top: (RIBBON.y + 2) * s, width: (RIBBON.width - 4) * s, height: (RIBBON.height - 4) * s }]}>
        <Text allowFontScaling={false} style={[styles.ribbonText, { fontSize: 22 * s, letterSpacing: 8 * s, marginRight: -8 * s }]}>EXTREME</Text>
        <Animated.View style={[styles.shine, { width: 34 * s, transform: [{ translateX: shineX }, { skewX: '-20deg' }] }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ribbon: { position: 'absolute', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ribbonText: { color: '#FFFFFF', fontWeight: '900', textShadowColor: '#5E060C', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
  shine: { position: 'absolute', top: -10, bottom: -10, left: 0, backgroundColor: '#FFFFFF', opacity: 0.35 },
});
