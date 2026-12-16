import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Screen, { Card, SectionLabel, useScale } from '../components/Screen';
import CodeTiles from '../components/CodeTiles';
import { JoinArt } from '../components/HomeArt';
import PrimaryButton from '../components/PrimaryButton';
import { useSettings } from '../settings/SettingsContext';
import { WAKE_TIMEOUT_MS, call, setSession } from '../socket/socketClient';
import { colors } from '../theme/colors';

const CODE_LENGTH = 6;

export default function JoinRoomScreen({ navigation }) {
  const s = useScale();
  const { settings } = useSettings();
  const input = useRef(null);
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const join = async () => {
    if (code.length !== CODE_LENGTH) {
      setError('Enter the 6-character room code');
      return;
    }
    setBusy(true);
    setError(null);
    const response = await call('join_room', { code, name: settings.playerName }, WAKE_TIMEOUT_MS);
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
    <Screen title="Join Room" subtitle="Ask the host for the room code" onBack={() => navigation.goBack()}>
      <View style={styles.form}>
        {/* Hidden while typing, when the keyboard needs the room. */}
        {focused ? null : <View style={[styles.art, { marginBottom: 20 * s }]}><JoinArt height={150 * s} /></View>}
        <Card>
          <SectionLabel>Room code</SectionLabel>
          {/* One hidden input drives the six letter tiles. */}
          <Pressable onPress={() => input.current?.focus()}>
            <CodeTiles code={code} length={CODE_LENGTH} size={44 * s} active={focused ? Math.min(code.length, CODE_LENGTH - 1) : -1} />
          </Pressable>
          <TextInput
            ref={input}
            value={code}
            onChangeText={(value) => setCode(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={CODE_LENGTH}
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            caretHidden
            style={styles.hiddenInput}
          />
          <Text style={[styles.note, { fontSize: 12.5 * s, marginTop: 12 * s }]}>Joining as {settings.playerName || 'Player'}</Text>
        </Card>
        {error ? <Text style={[styles.error, { fontSize: 14 * s, marginTop: 16 * s }]}>{error}</Text> : null}
      </View>
      <PrimaryButton
        title={busy ? 'Joining…' : 'Join Room'}
        tone="blue"
        disabled={busy || code.length !== CODE_LENGTH}
        onPress={join}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { flex: 1, justifyContent: 'center' },
  art: { alignItems: 'center' },
  hiddenInput: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  note: { color: colors.muted, fontWeight: '600', textAlign: 'center' },
  error: { color: colors.danger, fontWeight: '800', textAlign: 'center' },
});
