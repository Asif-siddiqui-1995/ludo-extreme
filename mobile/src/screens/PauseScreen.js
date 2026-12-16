import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Screen, { Card, useScale } from '../components/Screen';
import { PauseIcon } from '../components/HomeIcons';
import PrimaryButton from '../components/PrimaryButton';
import { call } from '../socket/socketClient';
import { colors, pastels } from '../theme/colors';

export default function PauseScreen({ navigation, route }) {
  const s = useScale();
  const online = Boolean(route.params?.online);
  const resume = () => {
    if (online) call('resume_game');
    navigation.goBack();
  };
  const badge = 84 * s;
  return (
    <Screen>
      <View style={styles.center}>
        <Card style={[styles.card, { paddingTop: badge / 2 + 14 * s, marginTop: badge / 2 }]}>
          <View style={[styles.badge, { width: badge, height: badge, borderRadius: badge / 2, top: -badge / 2, left: '50%', marginLeft: -badge / 2 }]}>
            <PauseIcon size={badge * 0.5} />
          </View>
          <Text style={[styles.title, { fontSize: 30 * s }]}>Paused</Text>
          {online ? <Text style={[styles.note, { fontSize: 14 * s }]}>The match is paused for everyone in the room.</Text> : null}
          <View style={{ gap: 12 * s, marginTop: 18 * s, alignSelf: 'stretch' }}>
            <PrimaryButton title="Resume" onPress={resume} />
            <PrimaryButton title="How to Play" tone="blue" onPress={() => navigation.navigate('Rules')} />
            <PrimaryButton title="Exit Match" tone="danger" onPress={() => navigation.popToTop()} />
          </View>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
  card: { alignItems: 'center' },
  badge: { position: 'absolute', backgroundColor: pastels.blue[0], borderWidth: 1.5, borderColor: pastels.blue[2], alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontWeight: '900' },
  note: { color: colors.muted, fontWeight: '600', textAlign: 'center', marginTop: 6 },
});
