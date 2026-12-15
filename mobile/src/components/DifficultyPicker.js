import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import GradientFill from './GradientFill';
import { useScale } from './Screen';
import { DIFFICULTIES } from '../game/engine';
import { colors } from '../theme/colors';

// Per level, from calm to wild: tile gradient, face color, mouth and brows.
const LEVELS = {
  Easy: { tile: ['#5FD45A', '#118A38'], face: '#B8F5A6', mouth: 'M7 14 Q12 20 17 14', brows: '' },
  Normal: { tile: ['#4DB4FB', '#1560D2'], face: '#BFE6FF', mouth: 'M7.5 15.5 H16.5', brows: '' },
  Hard: { tile: ['#FFB347', '#E0620A'], face: '#FFDDA8', mouth: 'M7.5 17 Q12 13 16.5 17', brows: 'M6.5 7 L10 8 M17.5 7 L14 8' },
  Extreme: { tile: ['#FF6B62', '#B80F1A'], face: '#FFB3AC', mouth: 'M7 17.5 L9.5 15 L12 17.5 L14.5 15 L17 17.5', brows: 'M5.5 5.5 L10.5 8.5 M18.5 5.5 L13.5 8.5' },
};

function Mood({ level, size }) {
  const { face, mouth, brows } = LEVELS[level];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={10.8} fill={face} stroke={colors.ink} strokeWidth={1.8} />
      <Circle cx={8.4} cy={10.4} r={1.6} fill={colors.ink} />
      <Circle cx={15.6} cy={10.4} r={1.6} fill={colors.ink} />
      <Path d={`${mouth} ${brows}`} stroke={colors.ink} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

// Four tiles, one per level, each with its own color and face. The chosen
// one is bright in a gold frame; the others are dimmed.
export default function DifficultyPicker({ value, onChange }) {
  const s = useScale();
  return (
    <View style={[styles.row, { gap: 8 * s }]}>
      {DIFFICULTIES.map((level) => {
        const selected = level === value;
        const [top, bottom] = LEVELS[level].tile;
        return (
          <Pressable
            key={level}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={level}
            onPress={() => onChange(level)}
            style={({ pressed }) => [
              styles.tile,
              { borderRadius: 15 * s, paddingVertical: 8 * s, gap: 4 * s },
              selected && styles.tileSelected,
              pressed && { transform: [{ scale: 0.95 }] },
            ]}
          >
            <GradientFill id={`level-${level}`} from={top} to={bottom} />
            {selected ? null : <View style={[StyleSheet.absoluteFill, styles.dim]} />}
            <Mood level={level} size={32 * s} />
            <Text allowFontScaling={false} style={[styles.name, { fontSize: 13 * s }]} numberOfLines={1} adjustsFontSizeToFit>{level}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tile: { flex: 1, alignItems: 'center', borderWidth: 3, borderColor: '#FFFFFF33', paddingHorizontal: 2, overflow: 'hidden' },
  tileSelected: { borderColor: colors.gold },
  dim: { backgroundColor: '#071638', opacity: 0.45 },
  name: { color: '#FFFFFF', fontWeight: '900', textShadowColor: '#0009', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
});
