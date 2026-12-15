import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Avatar from '../components/Avatar';
import Backdrop from '../components/Backdrop';
import HomeEmblem from '../components/HomeEmblem';
import IconButton from '../components/IconButton';
import LogoTitle from '../components/LogoTitle';
import ModeCard from '../components/ModeCard';
import { BookArt, GlobeArt, PassArt, RobotArt } from '../components/HomeArt';
import { GearIcon, MusicIcon, SpeakerIcon } from '../components/HomeIcons';
import { useSettings } from '../settings/SettingsContext';
import { colors } from '../theme/colors';
import { DESIGN_WIDTH, screenScale } from '../theme/scale';

const CARD_HEIGHT = 128;
const MODES = [
  { id: 'online', title: 'Play Online', subtitle: 'Create or join a room', colors: ['#5CC3FF', '#1769E0', '#0A3A8C'], Art: GlobeArt, to: ['ModeSelection'] },
  { id: 'bots', title: 'Play With Bots', subtitle: 'Easy to Extreme bots', colors: ['#7BE66B', '#159A41', '#07591F'], Art: RobotArt, to: ['ColorSelection', { mode: 'bots' }] },
  { id: 'local', title: 'Local Match', subtitle: 'Pass the phone, 2-4 players', colors: ['#FFC163', '#F2700C', '#8F3B00'], Art: PassArt, to: ['ColorSelection', { mode: 'local' }] },
  { id: 'rules', title: 'How to Play', subtitle: 'Learn the rules', colors: ['#C79BFF', '#7A3BE0', '#41178A'], Art: BookArt, to: ['Rules'] },
];

// Entrance animation: each piece rises and fades in, one after another.
function useEntrance(count) {
  const values = useRef(Array.from({ length: count }, () => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.stagger(80, values.map((value) => Animated.spring(value, {
      toValue: 1, speed: 9, bounciness: 9, useNativeDriver: true,
    }))).start();
  }, [values]);
  return (index, distance = 40) => ({
    opacity: values[index],
    transform: [{ translateY: values[index].interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
  });
}

export default function HomeScreen({ navigation }) {
  const { width, height } = useWindowDimensions();
  const s = screenScale(width, height);
  const { settings, updateSettings } = useSettings();
  const enter = useEntrance(3 + MODES.length);
  const name = settings.playerName || 'Player';
  const gap = 12 * s;
  const contentWidth = Math.min(width, DESIGN_WIDTH * s) - 32 * s;
  const cardWidth = Math.floor((contentWidth - gap) / 2);

  return (
    <View style={styles.root}>
      <Backdrop width={width} height={height + 80} focusY={height * 0.4} />
      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.topRow, { width: contentWidth }, enter(0, -20)]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${name}. Edit your name`}
            onPress={() => navigation.navigate('Settings')}
            style={({ pressed }) => [styles.profile, { height: 50 * s, marginRight: 10 * s }, pressed && { opacity: 0.8 }]}
          >
            <View style={[styles.namePlate, { height: 36 * s, marginLeft: 24 * s, paddingLeft: 34 * s, paddingRight: 12 * s, borderRadius: 12 * s }]}>
              <Text style={[styles.name, { fontSize: 15 * s }]} numberOfLines={1}>{name}</Text>
            </View>
            <Avatar size={50 * s} name={name} style={styles.avatar} />
          </Pressable>
          <View style={[styles.quick, { gap: 8 * s }]}>
            <IconButton label="Music" checked={settings.music} icon={<MusicIcon size={24 * s} on={settings.music} />} onPress={() => updateSettings({ music: !settings.music })} size={44 * s} />
            <IconButton label="Sound effects" checked={settings.sound} icon={<SpeakerIcon size={24 * s} on={settings.sound} />} onPress={() => updateSettings({ sound: !settings.sound })} size={44 * s} />
            <IconButton label="Settings" icon={<GearIcon size={25 * s} />} onPress={() => navigation.navigate('Settings')} size={44 * s} />
          </View>
        </Animated.View>

        <Animated.View style={enter(1, -40)}>
          <LogoTitle s={s * 0.94} />
        </Animated.View>
        <Animated.View style={[{ marginTop: -16 * s }, enter(2, -30)]}>
          <HomeEmblem size={312 * s} />
        </Animated.View>

        <View style={[styles.grid, { width: contentWidth, gap, marginBottom: 8 * s }]}>
          {MODES.map(({ id, title, subtitle, colors: cardColors, Art, to }, index) => (
            <Animated.View key={id} style={enter(3 + index)}>
              <ModeCard
                id={id}
                title={title}
                subtitle={subtitle}
                colors={cardColors}
                art={<Art height={78 * s} />}
                width={cardWidth}
                height={Math.round(CARD_HEIGHT * s)}
                scale={s}
                onPress={() => navigation.navigate(...to)}
              />
            </Animated.View>
          ))}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A1C57' },
  safe: { flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  profile: { flexShrink: 1, justifyContent: 'center' },
  namePlate: { backgroundColor: '#071638CC', borderWidth: 2, borderColor: colors.rim, justifyContent: 'center' },
  name: { color: '#FFFFFF', fontWeight: '900' },
  avatar: { position: 'absolute', left: 0, top: 0 },
  quick: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
