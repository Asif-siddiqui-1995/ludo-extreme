import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import CodeTiles from '../components/CodeTiles';
import Screen, { Card, useScale } from '../components/Screen';
import PrimaryButton from '../components/PrimaryButton';
import { call, getSocket, leaveRoom } from '../socket/socketClient';
import { colorLabel, colors, playerColors } from '../theme/colors';

export default function LobbyScreen({ navigation, route }) {
  const s = useScale();
  const { session } = route.params;
  const [room, setRoom] = useState(route.params.room);
  const [error, setError] = useState(null);
  const starting = useRef(false);

  useEffect(() => {
    const socket = getSocket();
    const onRoom = (next) => setRoom(next);
    const onStarted = ({ room: nextRoom, game }) => {
      starting.current = true;
      navigation.replace('Game', { mode: 'online', session, room: nextRoom, game });
    };
    socket.on('room_updated', onRoom);
    socket.on('game_started', onStarted);
    call('request_game_state').then((response) => {
      if (response.ok) setRoom(response.data.room);
    });
    return () => {
      socket.off('room_updated', onRoom);
      socket.off('game_started', onStarted);
      if (!starting.current) leaveRoom();
    };
  }, [navigation, session]);

  const me = room.players.find((player) => player.id === session.playerId);
  const isHost = room.hostId === session.playerId;
  const run = async (event, payload) => {
    const response = await call(event, payload);
    setError(response.ok ? null : response.message);
  };

  const openSlots = Math.max(0, room.capacity - room.players.length);
  const everyoneReady = room.players.length >= 2 && room.players.every((player) => player.ready);
  const slotHeight = 68 * s;
  const avatar = 48 * s;

  return (
    <Screen title="Lobby" subtitle={`${room.players.length} of ${room.capacity} players · ${room.difficulty || 'Extreme'}`} onBack={() => navigation.popToTop()}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Room code ${room.code}. Tap to share`}
        onPress={() => Share.share({ message: `Join my LUDO EXTREME room: ${room.code}` })}
      >
        <Card highlighted style={styles.codeCard}>
          <Text style={[styles.codeLabel, { fontSize: 12 * s }]}>ROOM CODE</Text>
          <View style={{ marginVertical: 8 * s }}><CodeTiles code={room.code} size={40 * s} /></View>
          <View style={[styles.sharePill, { paddingHorizontal: 12 * s, paddingVertical: 4 * s, borderRadius: 12 * s }]}>
            <Text style={[styles.shareText, { fontSize: 12 * s }]}>TAP TO SHARE</Text>
          </View>
        </Card>
      </Pressable>

      <View style={[styles.slots, { gap: 10 * s }]}>
        {room.players.map((player) => (
          <View key={player.id} style={[styles.slot, { height: slotHeight, borderRadius: 18 * s, paddingHorizontal: 12 * s }, player.id === session.playerId && styles.slotMine]}>
            <Avatar size={avatar} name={player.name} isBot={player.isBot} color={playerColors[player.color]} style={{ marginRight: 12 * s }} />
            <View style={styles.nameBox}>
              <Text style={[styles.name, { fontSize: 16 * s }]} numberOfLines={1}>
                {player.name}{player.id === session.playerId ? ' (you)' : ''}
              </Text>
              <Text style={[styles.meta, { fontSize: 12 * s }]} numberOfLines={1}>
                {colorLabel(player.color)}{player.id === room.hostId ? ' · Host' : ''}{player.isBot ? ` · ${player.difficulty || room.difficulty} bot` : ''}
              </Text>
            </View>
            {isHost && player.isBot ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${player.name}`}
                onPress={() => run('remove_bot', { playerId: player.id })}
                style={[styles.remove, { width: 36 * s, height: 36 * s, borderRadius: 18 * s }]}
              >
                <Text style={[styles.removeText, { fontSize: 14 * s }]}>✕</Text>
              </Pressable>
            ) : (
              <View style={[styles.badge, { paddingHorizontal: 10 * s, paddingVertical: 4 * s, borderRadius: 10 * s }, player.ready ? styles.badgeReady : styles.badgeWaiting]}>
                <Text style={[styles.badgeText, { fontSize: 11 * s }]}>{player.ready ? 'READY' : 'WAITING'}</Text>
              </View>
            )}
          </View>
        ))}
        {Array.from({ length: openSlots }, (_, index) => (
          <View key={`open-${index}`} style={[styles.slot, styles.openSlot, { height: slotHeight, borderRadius: 18 * s, paddingHorizontal: 12 * s }]}>
            <View style={[styles.openAvatar, { width: avatar, height: avatar, borderRadius: 12 * s, marginRight: 12 * s }]}>
              <Text style={[styles.openPlus, { fontSize: 22 * s }]}>+</Text>
            </View>
            <Text style={[styles.openText, { fontSize: 15 * s }]}>Open slot</Text>
            {isHost ? <PrimaryButton compact title="+ Bot" tone="surface" style={{ width: 96 * s }} onPress={() => run('add_bot')} /> : null}
          </View>
        ))}
      </View>

      {error ? <Text style={[styles.error, { fontSize: 14 * s, marginBottom: 10 * s }]}>{error}</Text> : null}
      <View style={{ gap: 10 * s }}>
        {isHost ? (
          <PrimaryButton
            title={everyoneReady ? 'Start Game' : 'Waiting for players…'}
            tone={everyoneReady ? 'primary' : 'surface'}
            onPress={() => run('start_game')}
          />
        ) : (
          <PrimaryButton
            title={me?.ready ? 'Not Ready' : "I'm Ready"}
            tone={me?.ready ? 'surface' : 'primary'}
            onPress={() => run('player_ready', { ready: !me?.ready })}
          />
        )}
        <PrimaryButton title="Leave Room" tone="danger" onPress={() => navigation.popToTop()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  codeCard: { alignItems: 'center', paddingVertical: 12 },
  codeLabel: { color: colors.gold, fontWeight: '900', letterSpacing: 1.5 },
  sharePill: { backgroundColor: colors.gold },
  shareText: { color: '#3A2600', fontWeight: '900', letterSpacing: 1 },
  slots: { flex: 1, justifyContent: 'center' },
  slot: { backgroundColor: colors.panel, borderWidth: 2, borderBottomWidth: 5, borderColor: colors.rim, borderBottomColor: colors.rimShade, flexDirection: 'row', alignItems: 'center' },
  slotMine: { backgroundColor: '#2A1C6BF0', borderColor: colors.gold },
  openSlot: { borderStyle: 'dashed', borderBottomWidth: 2, borderColor: '#FFE08A88', borderBottomColor: '#FFE08A88', backgroundColor: '#0B226399' },
  openAvatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: '#FFE08A88' },
  openPlus: { color: colors.gold, fontWeight: '900' },
  openText: { color: colors.muted, fontWeight: '800', flex: 1 },
  nameBox: { flex: 1 },
  name: { color: colors.text, fontWeight: '900' },
  meta: { color: colors.muted, fontWeight: '700', marginTop: 2 },
  badge: { borderWidth: 1.5 },
  badgeReady: { backgroundColor: '#22B14C', borderColor: '#7CFF6B' },
  badgeWaiting: { backgroundColor: colors.surfaceLight, borderColor: colors.border },
  badgeText: { color: '#FFFFFF', fontWeight: '900', letterSpacing: 1 },
  remove: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8202A', borderWidth: 2, borderColor: '#FFFFFF66' },
  removeText: { color: '#FFFFFF', fontWeight: '900' },
  error: { color: colors.danger, fontWeight: '800', textAlign: 'center' },
});
