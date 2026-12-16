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
import { colorLabel, colors, pastels } from '../theme/colors';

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

// Outline and check mark of the chosen tile.
const STRONG = { red: '#D3202A', green: '#128A3D', yellow: '#A87B00', blue: '#1276A6' };

function ColorTile({ color, selected, onPress, s }) {
  const [top, bottom, border] = pastels[color];
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={colorLabel(color)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { borderRadius: 18 * s, height: 76 * s, paddingHorizontal: 10 * s, borderColor: selected ? STRONG[color] : border },
        pressed && { transform: [{ scale: 0.96 }] },
      ]}
    >
      <GradientFill id={`tile-${color}`} from={top} to={bottom} />
      <Svg width={46 * s} height={62 * s} viewBox="0 0 46 62">
        <Defs>{pinGradients()}</Defs>
        <PinRing x={23} y={50} r={11} />
        <Pin x={23} y={53} r={14} color={color} />
      </Svg>
      <Text style={[styles.tileText, { fontSize: 18 * s }]}>{colorLabel(color)}</Text>
      {selected ? (
        <View style={[styles.check, { width: 24 * s, height: 24 * s, borderRadius: 12 * s, top: 7 * s, right: 7 * s, backgroundColor: STRONG[color] }]}>
          <Svg width={14 * s} height={14 * s} viewBox="0 0 24 24">
            <Path d="M4 12.5 L10 18 L20 6" stroke="#FFFFFF" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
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
  tile: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2.5, overflow: 'hidden' },
  tileText: { color: colors.text, fontWeight: '800' },
  check: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
