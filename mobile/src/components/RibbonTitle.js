import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const WIDTH = 250;
const HEIGHT = 54;

// Page title on the same red ribbon as the logo.
export default function RibbonTitle({ title, s = 1 }) {
  return (
    <View style={{ width: WIDTH * s, height: HEIGHT * s }}>
      <Svg width={WIDTH * s} height={HEIGHT * s} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="title-ribbon" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FF4B52" />
            <Stop offset="1" stopColor="#B50D18" />
          </LinearGradient>
        </Defs>
        <Path d="M2 14 H46 V52 H2 L13 33 Z M248 14 H204 V52 H248 L237 33 Z" fill="#8E0912" stroke="#071638" strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M25 42 L46 52 V42 Z M225 42 L204 52 V42 Z" fill="#4E0409" />
        <Path d="M24 3 H226 V43 H24 Z" fill="url(#title-ribbon)" stroke="#FFC928" strokeWidth={3.5} strokeLinejoin="round" />
        <Path d="M27 6 H223 V21 H27 Z" fill="#FFFFFF" opacity={0.14} />
      </Svg>
      <View style={[styles.label, { left: 30 * s, right: 30 * s, top: 4 * s, height: 38 * s }]}>
        <Text accessibilityRole="header" allowFontScaling={false} style={[styles.text, { fontSize: 22 * s }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  text: { color: '#FFFFFF', fontWeight: '900', letterSpacing: 0.5, textShadowColor: '#5E060C', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
});
