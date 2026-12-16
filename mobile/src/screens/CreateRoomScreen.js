import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import Screen, { Card, ChoiceRow, SectionLabel, useScale } from '../components/Screen';
import PrimaryButton from '../components/PrimaryButton';
import DifficultyPicker from '../components/DifficultyPicker';
import { cleanDifficulty } from '../game/engine';
import { useSettings } from '../settings/SettingsContext';
import { WAKE_TIMEOUT_MS, call, setSession } from '../socket/socketClient';
import { colors } from '../theme/colors';

export default function CreateRoomScreen({ navigation }) {
  const s = useScale();
  const { settings, updateSettings } = useSettings();
  const [difficulty, setDifficulty] = useState(cleanDifficulty(settings.difficulty));
  const [capacity, setCapacity] = useState(4);
  const [bots, setBots] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const name = settings.playerName || 'Player';

  const create = async () => {
    setBusy(true);
    setError(null);
    updateSettings({ difficulty });
    const response = await call('create_room', { name, capacity, bots: Math.min(bots, capacity - 1), difficulty }, WAKE_TIMEOUT_MS);
    setBusy(false);
    if (!response.ok) {
      setError(response.message);
      return;
    }
    const { room, playerId, secret } = response.data;
    const session = { code: room.code, playerId, secret };
    setSession(session);
    navigation.replace('Lobby', { session, room });
  };

  return (
    <Screen title="Create Room" subtitle="You will be the host" onBack={() => navigation.goBack()}>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.form, { gap: 14 * s, paddingBottom: 14 * s }]} showsVerticalScrollIndicator={false}>
        <Card highlighted style={styles.hostRow}>
          <Avatar size={52 * s} name={name} style={{ marginRight: 12 * s }} />
          <View style={styles.hostText}>
            <Text style={[styles.hostLabel, { fontSize: 12 * s }]}>Playing as</Text>
            <Text style={[styles.hostName, { fontSize: 18 * s }]} numberOfLines={1}>{name}</Text>
          </View>
        </Card>

        <Card>
          <SectionLabel>Players in the room</SectionLabel>
          <ChoiceRow
            options={[2, 3, 4]}
            value={capacity}
            onChange={(value) => {
              setCapacity(value);
              setBots((count) => Math.min(count, value - 1));
            }}
          />
          <View style={{ height: 18 * s }} />
          <SectionLabel>Bots to add now</SectionLabel>
          <ChoiceRow options={[0, 1, 2, 3].filter((count) => count < capacity)} value={bots} onChange={setBots} />
          <Text style={[styles.note, { fontSize: 12.5 * s, marginTop: 12 * s }]}>You can add more bots in the lobby.</Text>
        </Card>

        <Card>
          <SectionLabel>Difficulty (kill chance)</SectionLabel>
          <DifficultyPicker value={difficulty} onChange={setDifficulty} />
        </Card>

        {error ? <Text style={[styles.error, { fontSize: 14 * s }]}>{error}</Text> : null}
      </ScrollView>
      <PrimaryButton title={busy ? 'Creating…' : 'Create Room'} disabled={busy} onPress={create} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  form: { flexGrow: 1, justifyContent: 'center' },
  hostRow: { flexDirection: 'row', alignItems: 'center' },
  hostText: { flex: 1 },
  hostLabel: { color: colors.muted, fontWeight: '600' },
  hostName: { color: colors.text, fontWeight: '800' },
  note: { color: colors.muted, fontWeight: '600', textAlign: 'center' },
  error: { color: colors.danger, fontWeight: '800', textAlign: 'center' },
});
