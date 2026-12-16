import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Screen, { Card, SectionLabel, useScale } from '../components/Screen';
import Avatar from '../components/Avatar';
import PrimaryButton from '../components/PrimaryButton';
import ToggleRow from '../components/ToggleRow';
import { MusicIcon, SpeakerIcon, VibrateIcon } from '../components/HomeIcons';
import { useSettings } from '../settings/SettingsContext';
import { SOCKET_URL } from '../socket/socketClient';
import { colors } from '../theme/colors';

export default function SettingsScreen({ navigation }) {
  const s = useScale();
  const { settings, updateSettings } = useSettings();
  const [name, setName] = useState(settings.playerName);
  const icon = 24 * s;

  const save = () => {
    updateSettings({ playerName: name.trim().slice(0, 24) || 'Player' });
    navigation.goBack();
  };

  return (
    <Screen title="Settings" onBack={() => navigation.goBack()}>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.body, { gap: 16 * s, paddingBottom: 14 * s }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Card>
          <SectionLabel>Player name</SectionLabel>
          <View style={[styles.nameRow, { gap: 12 * s }]}>
            <Avatar size={60 * s} name={name.trim() || 'Player'} />
            <TextInput
              accessibilityLabel="Player name"
              value={name}
              onChangeText={setName}
              maxLength={24}
              placeholder="Player"
              placeholderTextColor={colors.muted}
              style={[styles.input, { height: 54 * s, borderRadius: 14 * s, fontSize: 18 * s, paddingHorizontal: 14 * s }]}
            />
          </View>
        </Card>
        <Card>
          <SectionLabel>Sound and feel</SectionLabel>
          <ToggleRow s={s} icon={<SpeakerIcon size={icon} on={settings.sound} />} label="Sound effects" hint="Dice, hops and captures" value={settings.sound} onChange={(sound) => updateSettings({ sound })} />
          <ToggleRow s={s} icon={<MusicIcon size={icon} on={settings.music} />} label="Music" hint="Soft background music" value={settings.music} onChange={(music) => updateSettings({ music })} />
          <ToggleRow s={s} last icon={<VibrateIcon size={icon} />} label="Haptic feedback" hint="Vibrate on rolls and captures" value={settings.haptics} onChange={(haptics) => updateSettings({ haptics })} />
        </Card>
        <Text style={[styles.server, { fontSize: 12 * s }]}>Game server: {SOCKET_URL}</Text>
      </ScrollView>
      <PrimaryButton title="Save" onPress={save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  body: { flexGrow: 1, justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, backgroundColor: colors.well, color: colors.text, borderWidth: 1.5, borderColor: colors.border, fontWeight: '700' },
  server: { color: colors.muted, textAlign: 'center', fontWeight: '600' },
});
