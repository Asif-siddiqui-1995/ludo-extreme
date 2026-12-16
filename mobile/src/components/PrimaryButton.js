import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import GradientFill from './GradientFill';
import { colors, pastels } from '../theme/colors';
import { screenScale } from '../theme/scale';

const [redTop, redBottom, redBorder, redText] = pastels.red;

// [top, bottom, border, lower edge, text]
const TONES = {
  primary: ['#22A454', '#128A3D', '#128A3D', '#0B6B2D', '#FFFFFF'],
  blue: ['#3486F5', '#1465DB', '#1465DB', '#0D4BA6', '#FFFFFF'],
  selected: ['#7A57DE', '#6440CC', '#6440CC', '#45278F', '#FFFFFF'],
  surface: [colors.surface, '#F6F5F9', colors.border, colors.edge, colors.text],
  disabled: ['#E4E4EC', '#DADAE5', '#CFCFDC', '#C0C0CF', '#5C6377'],
  danger: [redTop, redBottom, redBorder, '#EBA39D', redText],
};

// Rounded button that presses down. `compact` is for option pickers, which
// also pass `selected`.
export default function PrimaryButton({ title, onPress, tone = 'primary', style, compact = false, disabled = false, selected }) {
  const { width, height } = useWindowDimensions();
  const s = screenScale(width, height);
  const face = disabled ? 'disabled' : tone;
  const press = useRef(new Animated.Value(0)).current;
  const [top, bottom, border, base, text] = TONES[face];
  const faceHeight = Math.round((compact ? 46 : 58) * s);
  const depth = Math.round((compact ? 3 : 4) * s);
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
      style={[{ height: faceHeight + depth }, style]}
    >
      <View style={[styles.base, { top: depth, height: faceHeight, borderRadius: radius, backgroundColor: base }]} />
      <Animated.View style={[styles.face, { height: faceHeight, borderRadius: radius, borderColor: border, transform: [{ translateY }] }]}>
        <GradientFill id={`button-${face}`} from={top} to={bottom} />
        <Text
          allowFontScaling={false}
          style={[styles.label, { color: text, fontSize: (compact ? 16 : 19) * s }]}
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
  face: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1.5, overflow: 'hidden' },
  label: { fontWeight: '800', letterSpacing: 0.2 },
});
