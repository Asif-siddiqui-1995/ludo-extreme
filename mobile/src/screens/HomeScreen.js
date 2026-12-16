import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import Backdrop, { WAVE_HEIGHT } from '../components/Backdrop';
import IconButton from '../components/IconButton';
import HomeBoard from '../components/home/HomeBoard';
import HomeCard from '../components/home/HomeCard';
import { BookPicture, GlobePicture, PhonePicture, RobotPicture } from '../components/home/HomeCardArt';
import HomeLogo from '../components/home/HomeLogo';
import { GearIcon, MusicIcon, SpeakerIcon } from '../components/HomeIcons';
import { useSettings } from '../settings/SettingsContext';
import { colors, pastels } from '../theme/colors';
import { DESIGN_WIDTH, screenScale } from '../theme/scale';

const CARD_HEIGHT = 104;
const MODES = [
  { id: 'online', title: 'Play Online', subtitle: 'Create or join a room', tint: pastels.blue, Art: GlobePicture, to: ['ModeSelection'] },
  { id: 'bots', title: 'Play With Bots', subtitle: 'Easy to Extreme bots', tint: pastels.green, Art: RobotPicture, to: ['ColorSelection', { mode: 'bots' }] },
  { id: 'local', title: 'Local Match', subtitle: 'Pass the phone, 2-4 players', tint: pastels.orange, Art: PhonePicture, to: ['ColorSelection', { mode: 'local' }] },
  { id: 'rules', title: 'How to Play', subtitle: 'Learn the rules', tint: pastels.purple, Art: BookPicture, to: ['Rules'] },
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
  const insets = useSafeAreaInsets();
  const s = screenScale(width, height);
  const { settings, updateSettings } = useSettings();
  const enter = useEntrance(3 + MODES.length);
  const name = settings.playerName || 'Player';
  const gap = 10 * s;
  const contentWidth = Math.min(width, DESIGN_WIDTH * s) - 28 * s;
  const cardWidth = Math.floor((contentWidth - gap) / 2);

  return (
    <View style={styles.root}>
      <Backdrop width={width} height={height} s={s} bottomInset={insets.bottom} />
      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.topRow, { width: contentWidth, marginTop: 10 * s }, enter(0, -20)]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${name}. Edit your name`}
            onPress={() => navigation.navigate('Settings')}
            style={({ pressed }) => [styles.profile, { height: 40 * s, borderRadius: 20 * s, paddingLeft: 4 * s, paddingRight: 18 * s, marginRight: 10 * s }, pressed && { opacity: 0.7 }]}
          >
            <Svg width={32 * s} height={32 * s} viewBox="0 0 32 32">
              <Circle cx={16} cy={16} r={16} fill={colors.accent} />
              <Circle cx={16} cy={12} r={4.8} fill="#FFFFFF" />
              <Path d="M8 24.5 C8 20 11 18.2 16 18.2 C21 18.2 24 20 24 24.5 Q16 26 8 24.5 Z" fill="#FFFFFF" />
            </Svg>
            <Text allowFontScaling={false} style={[styles.name, { fontSize: 15 * s, marginLeft: 10 * s }]} numberOfLines={1}>{name}</Text>
          </Pressable>
          <View style={[styles.quick, { gap: 9 * s }]}>
            <IconButton label="Music" checked={settings.music} icon={<MusicIcon size={21 * s} on={settings.music} />} onPress={() => updateSettings({ music: !settings.music })} size={40 * s} />
            <IconButton label="Sound effects" checked={settings.sound} icon={<SpeakerIcon size={21 * s} on={settings.sound} />} onPress={() => updateSettings({ sound: !settings.sound })} size={40 * s} />
            <IconButton label="Settings" icon={<GearIcon size={23 * s} />} onPress={() => navigation.navigate('Settings')} size={40 * s} />
          </View>
        </Animated.View>

        <View style={styles.hero}>
          <Animated.View style={enter(1, -40)}><HomeLogo width={236 * s} /></Animated.View>
          <Animated.View style={[{ marginTop: 14 * s }, enter(2, -30)]}><HomeBoard size={356 * s} /></Animated.View>
        </View>

        <View style={[styles.grid, { width: contentWidth, columnGap: gap, rowGap: 16 * s, marginBottom: (WAVE_HEIGHT + 12) * s }]}>
          {MODES.map(({ id, title, subtitle, tint, Art, to }, index) => (
            <Animated.View key={id} style={enter(3 + index)}>
              <HomeCard
                id={id}
                title={title}
                subtitle={subtitle}
                colors={tint}
                art={<Art size={50 * s} />}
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
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, alignItems: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  profile: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FBF8F7', borderWidth: 1.5, borderColor: '#E9E3E6' },
  name: { color: colors.text, fontWeight: '800', flexShrink: 1 },
  quick: { flexDirection: 'row' },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
