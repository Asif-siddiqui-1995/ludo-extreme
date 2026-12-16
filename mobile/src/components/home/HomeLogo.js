import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

const WIDTH = 530;
const HEIGHT = 144;

// Letters as filled shapes, so they look the same on every phone: [path, face, edge].
const LETTERS = [
  ['M0 26 a20 20 0 0 1 20 -20 h11 a20 20 0 0 1 20 20 V93 H93 a22 22 0 0 1 0 44 H24 a24 24 0 0 1 -24 -24 Z', '#F02424', '#C4141A'],
  ['M122 26 a20 20 0 0 1 20 -20 h9 a20 20 0 0 1 20 20 V79 a12 12 0 0 0 24 0 V26 a20 20 0 0 1 20 -20 h9 a20 20 0 0 1 20 20 V78 a61 61 0 0 1 -122 0 Z', '#15A84A', '#0B8236'],
  ['M256 22 a20 20 0 0 1 20 -20 H314 a67.5 67.5 0 0 1 0 135 H276 a20 20 0 0 1 -20 -20 Z M302 47 V93 H313 a23 23 0 0 0 0 -46 Z', '#FFB005', '#DE8C00'],
  ['M461 0 a69 69 0 0 1 0 138 a69 69 0 0 1 0 -138 Z M461 47 a22 22 0 0 0 0 44 a22 22 0 0 0 0 -44 Z', '#187EFB', '#0C5CCB'],
];

// "LUDO" in round toy letters, over "EXTREME" between two lines. `width` is
// the width of the word LUDO.
function HomeLogo({ width }) {
  const u = width / WIDTH;
  const line = { width: 76 * u, height: 6 * u };
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Ludo Extreme" style={styles.root}>
      <Svg width={width} height={HEIGHT * u} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {LETTERS.map(([d, face, edge]) => (
          <G key={face}>
            <Path d={d} fill={edge} fillRule="evenodd" transform="translate(0 3.5)" />
            <Path d={d} fill={face} fillRule="evenodd" />
          </G>
        ))}
      </Svg>
      <View style={[styles.row, { marginTop: 12 * u, gap: 34 * u }]}>
        <View style={[styles.line, line]} />
        <Text allowFontScaling={false} style={[styles.word, { fontSize: 48 * u, lineHeight: 60 * u, letterSpacing: 15 * u, marginRight: -15 * u }]}>EXTREME</Text>
        <View style={[styles.line, line]} />
      </View>
    </View>
  );
}

export default memo(HomeLogo);

const styles = StyleSheet.create({
  root: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  line: { borderRadius: 4, backgroundColor: '#C3C6CF' },
  word: { color: '#1C2540', fontWeight: '900' },
});
