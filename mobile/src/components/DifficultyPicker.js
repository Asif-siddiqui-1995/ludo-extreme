import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import GradientFill from './GradientFill';
import { useScale } from './Screen';
import { DIFFICULTIES } from '../game/engine';
import { colors, pastels } from '../theme/colors';

// Per level, from calm to wild: tile colors, outline when chosen, face color, mouth and brows.
const LEVELS = {
  Easy: { tile: pastels.green, strong: '#128A3D', face: '#8FE07F', mouth: 'M7 14 Q12 20 17 14', brows: '' },
  Normal: { tile: pastels.blue, strong: '#1465DB', face: '#8CC8FF', mouth: 'M7.5 15.5 H16.5', brows: '' },
  Hard: { tile: pastels.orange, strong: '#D25A08', face: '#FFB76B', mouth: 'M7.5 17 Q12 13 16.5 17', brows: 'M6.5 7 L10 8 M17.5 7 L14 8' },
  Extreme: { tile: pastels.red, strong: '#D3202A', face: '#FF8F87', mouth: 'M7 17.5 L9.5 15 L12 17.5 L14.5 15 L17 17.5', brows: 'M5.5 5.5 L10.5 8.5 M18.5 5.5 L13.5 8.5' },
};

function Mood({ level, size }) {
  const { face, mouth, brows } = LEVELS[level];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={10.8} fill={face} stroke={colors.text} strokeWidth={1.8} />
      <Circle cx={8.4} cy={10.4} r={1.6} fill={colors.text} />
      <Circle cx={15.6} cy={10.4} r={1.6} fill={colors.text} />
      <Path d={`${mouth} ${brows}`} stroke={colors.text} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

// Four pale tiles, one per level, each with its own color and face. The chosen
// one has a strong outline.
export default function DifficultyPicker({ value, onChange }) {
  const s = useScale();
  return (
    <View style={[styles.row, { gap: 8 * s }]}>
      {DIFFICULTIES.map((level) => {
        const selected = level === value;
        const { tile: [top, bottom, border], strong } = LEVELS[level];
        return (
          <Pressable
            key={level}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={level}
            onPress={() => onChange(level)}
            style={({ pressed }) => [
              styles.tile,
              { borderRadius: 15 * s, paddingVertical: 8 * s, gap: 4 * s, borderColor: selected ? strong : border },
              pressed && { transform: [{ scale: 0.95 }] },
            ]}
          >
            <GradientFill id={`level-${level}`} from={top} to={bottom} />
            <Mood level={level} size={32 * s} />
            <Text allowFontScaling={false} style={[styles.name, selected && styles.nameSelected, { fontSize: 13 * s }]} numberOfLines={1} adjustsFontSizeToFit>{level}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tile: { flex: 1, alignItems: 'center', borderWidth: 2.5, paddingHorizontal: 2, overflow: 'hidden' },
  name: { color: colors.text, fontWeight: '700' },
  nameSelected: { fontWeight: '900' },
});
