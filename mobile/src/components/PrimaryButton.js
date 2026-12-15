import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import GradientFill from './GradientFill';
import { colors } from '../theme/colors';
import { screenScale } from '../theme/scale';

// [top, bottom, base, text]
const TONES = {
  primary: ['#5FD45A', '#118A38', '#07591F', '#FFFFFF'],
  blue: ['#4DB4FB', '#1560D2', '#0A3A8C', '#FFFFFF'],
  surface: ['#3A66CC', '#1C3F9C', '#0A2259', '#FFFFFF'],
  gold: ['#FFE784', '#FFB515', '#A86A00', colors.inkOnGold],
  danger: ['#FF6B62', '#C8121D', '#74070E', '#FFFFFF'],
};

// Chunky 3D button that presses down. `compact` is for option pickers, which
// also pass `selected`.
export default function PrimaryButton({ title, onPress, tone = 'primary', style, compact = false, disabled = false, selected }) {
  const { width, height } = useWindowDimensions();
  const s = screenScale(width, height);
  const press = useRef(new Animated.Value(0)).current;
  const [top, bottom, base, text] = TONES[tone] || TONES.primary;
  const faceHeight = Math.round((compact ? 46 : 58) * s);
  const depth = Math.round((compact ? 4 : 6) * s);
  const radius = (compact ? 14 : 20) * s;
  const animate = (toValue) => Animated.spring(press, { toValue, speed: 40, bounciness: 6, useNativeDriver: true }).start();
  const translateY = press.interpolate({ inputRange: [0, 1], outputRange: [0, depth - 1] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animate(1)}
      onPressOut={() => animate(0)}
      style={[{ height: faceHeight + depth, opacity: disabled ? 0.55 : 1 }, style]}
    >
      <View style={[styles.base, { top: depth, height: faceHeight, borderRadius: radius, backgroundColor: base }]} />
      <Animated.View style={[styles.face, { height: faceHeight, borderRadius: radius, borderWidth: compact ? 2 : 3, transform: [{ translateY }] }]}>
        <GradientFill id={`button-${tone}`} from={top} to={bottom} />
        <View style={styles.gloss} />
        <Text
          allowFontScaling={false}
          style={[styles.label, { color: text, fontSize: (compact ? 16 : 20) * s }, tone === 'gold' && styles.darkLabel]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {title}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { position: 'absolute', left: 0, right: 0 },
  face: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderColor: colors.rim, overflow: 'hidden' },
  gloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '42%', backgroundColor: '#FFFFFF', opacity: 0.16 },
  label: { fontWeight: '900', letterSpacing: 0.5, textShadowColor: '#0009', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  darkLabel: { textShadowColor: 'transparent' },
});
