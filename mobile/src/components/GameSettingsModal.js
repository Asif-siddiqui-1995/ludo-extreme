import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MusicIcon, SpeakerIcon, VibrateIcon } from './HomeIcons';
import PrimaryButton from './PrimaryButton';
import RibbonTitle from './RibbonTitle';
import ToggleRow from './ToggleRow';
import { useSettings } from '../settings/SettingsContext';
import { colors } from '../theme/colors';

// Quick settings opened from the gear in a match: sound, music, vibration.
export default function GameSettingsModal({ visible, onClose, difficulty, scale: s = 1 }) {
  const { settings, updateSettings } = useSettings();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close settings">
        <Pressable style={[styles.card, { borderRadius: 22 * s, padding: 18 * s, width: Math.min(340 * s, 420) }]} onPress={() => {}}>
          <View style={[styles.title, { marginTop: -42 * s, marginBottom: 12 * s }]}><RibbonTitle title="Settings" s={s} /></View>
          {difficulty ? (
            <View style={[styles.level, { borderRadius: 12 * s, paddingVertical: 6 * s, marginBottom: 8 * s }]}>
              <Text style={[styles.levelText, { fontSize: 13 * s }]}>
                Difficulty: {difficulty}
              </Text>
            </View>
          ) : null}
          <ToggleRow s={s} icon={<SpeakerIcon size={24 * s} on={settings.sound} />} label="Sound effects" hint="Dice, hops and captures" value={settings.sound} onChange={(sound) => updateSettings({ sound })} />
          <ToggleRow s={s} icon={<MusicIcon size={24 * s} on={settings.music} />} label="Music" hint="Soft background music" value={settings.music} onChange={(music) => updateSettings({ music })} />
          <ToggleRow s={s} last icon={<VibrateIcon size={24 * s} />} label="Vibration" hint="Haptic feedback" value={settings.haptics} onChange={(haptics) => updateSettings({ haptics })} />
          <PrimaryButton title="Done" onPress={onClose} style={{ marginTop: 14 * s }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#050D26B3', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#0B2263', borderWidth: 3, borderBottomWidth: 6, borderColor: colors.rim, borderBottomColor: colors.rimShade },
  title: { alignItems: 'center' },
  level: { backgroundColor: colors.ink, alignItems: 'center' },
  levelText: { color: colors.gold, fontWeight: '900', letterSpacing: 0.5 },
});
