import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Screen, { useScale } from '../components/Screen';
import ModeCard from '../components/ModeCard';
import { CreateArt, GlobeArt, JoinArt } from '../components/HomeArt';
import { SOCKET_URL } from '../socket/socketClient';
import { colors } from '../theme/colors';
import { DESIGN_WIDTH } from '../theme/scale';

export default function ModeSelectionScreen({ navigation }) {
  const s = useScale();
  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((Math.min(width, DESIGN_WIDTH * s) - (36 + 12) * s) / 2);
  const card = { width: cardWidth, height: Math.round(190 * s), scale: s };
  return (
    <Screen title="Play Online" subtitle="Play with friends anywhere" onBack={() => navigation.goBack()} focus={0.36}>
      <View style={[styles.center, { gap: 26 * s }]}>
        <GlobeArt height={210 * s} />
        <View style={[styles.cards, { gap: 12 * s }]}>
          <ModeCard
            {...card}
            id="create"
            title="Create Room"
            subtitle="Host and invite friends"
            colors={['#7BE66B', '#159A41', '#07591F']}
            art={<CreateArt height={112 * s} />}
            onPress={() => navigation.navigate('CreateRoom')}
          />
          <ModeCard
            {...card}
            id="join"
            title="Join Room"
            subtitle="Enter a 6-character code"
            colors={['#FFC163', '#F2700C', '#8F3B00']}
            art={<JoinArt height={112 * s} />}
            onPress={() => navigation.navigate('JoinRoom')}
          />
        </View>
      </View>
      <Text style={[styles.server, { fontSize: 12 * s }]} numberOfLines={1}>Game server: {SOCKET_URL}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cards: { flexDirection: 'row' },
  server: { color: colors.muted, fontWeight: '700', textAlign: 'center' },
});
