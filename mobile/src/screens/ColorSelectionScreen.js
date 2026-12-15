import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Path } from 'react-native-svg';
import Screen, { Card, ChoiceRow, SectionLabel, useScale } from '../components/Screen';
import GradientFill from '../components/GradientFill';
import Pin, { PinRing, pinGradients } from '../components/Pin';
import PrimaryButton from '../components/PrimaryButton';
import DifficultyPicker from '../components/DifficultyPicker';
import { COLORS, cleanDifficulty } from '../game/engine';
import { useSettings } from '../settings/SettingsContext';
import { colorLabel, colors } from '../theme/colors';

// Seat offsets from the chosen color, so a 2-player game sits opposite.
const SEAT_OFFSETS = [0, 2, 1, 3];

export function buildPlayers({ mode, color, count, playerName, difficulty }) {
  const start = COLORS.indexOf(color);
  return SEAT_OFFSETS.slice(0, count).map((offset, seat) => {
    const seatColor = COLORS[(start + offset) % COLORS.length];
    if (mode === 'bots' && seat > 0) {
      return { id: seatColor, color: seatColor, name: `${colorLabel(seatColor)} Bot`, isBot: true, difficulty };
    }
    const name = mode === 'bots' ? playerName || 'You' : colorLabel(seatColor);
    return { id: seatColor, color: seatColor, name, isBot: false };
  });
}

const TILE_SHADES = {
  red: ['#FF6B62', '#C8121D'],
  green: ['#4ED684', '#078040'],
  yellow: ['#FFEE6B', '#E0A800'],
  blue: ['#4DBDEB', '#0F6A94'],
};

function ColorTile({ color, selected, onPress, s }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={colorLabel(color)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { borderRadius: 18 * s, height: 76 * s, paddingHorizontal: 10 * s },
        selected && styles.tileSelected,
        pressed && { transform: [{ scale: 0.96 }] },
      ]}
    >
      <GradientFill id={`tile-${color}`} from={TILE_SHADES[color][0]} to={TILE_SHADES[color][1]} />
      <View style={styles.tileGloss} />
      <Svg width={46 * s} height={62 * s} viewBox="0 0 46 62">
        <Defs>{pinGradients()}</Defs>
        <PinRing x={23} y={50} r={11} />
        <Pin x={23} y={53} r={14} color={color} />
      </Svg>
      <Text style={[styles.tileText, { fontSize: 18 * s }]}>{colorLabel(color)}</Text>
      {selected ? (
        <View style={[styles.check, { width: 28 * s, height: 28 * s, borderRadius: 14 * s, top: 8 * s, right: 8 * s }]}>
          <Svg width={16 * s} height={16 * s} viewBox="0 0 24 24">
            <Path d="M4 12.5 L10 18 L20 6" stroke="#0E2A6B" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function ColorSelectionScreen({ navigation, route }) {
  const s = useScale();
  const mode = route.params?.mode === 'bots' ? 'bots' : 'local';
  const { settings, updateSettings } = useSettings();
  const [difficulty, setDifficulty] = useState(cleanDifficulty(settings.difficulty));
  const [selected, setSelected] = useState('red');
  const [count, setCount] = useState(mode === 'bots' ? 4 : 2);

  const start = () => {
    const players = buildPlayers({ mode, color: selected, count, playerName: settings.playerName, difficulty });
    updateSettings({ difficulty });
    navigation.navigate('Game', { mode, players, difficulty });
  };

  return (
    <Screen
      title={mode === 'bots' ? 'Play With Bots' : 'Local Match'}
      subtitle={mode === 'bots' ? 'You against the bots' : 'Pass the phone between players'}
      onBack={() => navigation.goBack()}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.body, { gap: 14 * s, paddingBottom: 14 * s }]} showsVerticalScrollIndicator={false}>
        <Card>
          <SectionLabel>{mode === 'bots' ? 'Your color' : 'First player color'}</SectionLabel>
          <View style={[styles.grid, { gap: 10 * s }]}>
            {COLORS.map((color) => (
              <View key={color} style={styles.gridCell}>
                <ColorTile color={color} selected={selected === color} onPress={() => setSelected(color)} s={s} />
              </View>
            ))}
          </View>
        </Card>
        <Card>
          <SectionLabel>{mode === 'bots' ? 'Players (you + bots)' : 'Players'}</SectionLabel>
          <ChoiceRow options={[2, 3, 4]} value={count} onChange={setCount} />
        </Card>
        <Card>
          <SectionLabel>Difficulty (kill chance)</SectionLabel>
          <DifficultyPicker value={difficulty} onChange={setDifficulty} />
        </Card>
      </ScrollView>
      <PrimaryButton title="Start Match" onPress={start} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  body: { flexGrow: 1, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  gridCell: { width: '48%', flexGrow: 1 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 3, borderColor: '#FFFFFF55', overflow: 'hidden' },
  tileSelected: { borderColor: colors.gold, borderWidth: 4 },
  tileGloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '45%', backgroundColor: '#FFFFFF', opacity: 0.18 },
  tileText: { color: '#FFFFFF', fontWeight: '900', textShadowColor: '#0007', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  check: { position: 'absolute', backgroundColor: colors.gold, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
