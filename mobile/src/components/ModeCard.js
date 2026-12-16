import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import GradientFill from './GradientFill';
import { colors as theme } from '../theme/colors';

// A tall pale card: a big picture with a name and description below it.
export default function ModeCard({ id, title, subtitle, colors: [light, deep, border], art, width, height, scale: s, onPress }) {
  const press = useRef(new Animated.Value(0)).current;
  const radius = 20 * s;
  const animate = (toValue) => Animated.spring(press, { toValue, speed: 40, bounciness: 6, useNativeDriver: true }).start();
  const scale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      onPressIn={() => animate(1)}
      onPressOut={() => animate(0)}
    >
      <Animated.View style={{ width, height, transform: [{ scale }] }}>
        <View style={[styles.shadow, { top: 5 * s, bottom: -5 * s, left: 3 * s, right: 3 * s, borderRadius: radius }]} />
        <View style={[styles.card, { borderRadius: radius, borderColor: border, padding: 10 * s }]}>
          <GradientFill id={`mode-${id}`} from={light} to={deep} />
          <View style={styles.art}>{art}</View>
          <Text allowFontScaling={false} style={[styles.title, { fontSize: 17 * s }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
          <Text allowFontScaling={false} style={[styles.subtitle, { fontSize: 12 * s, marginTop: 2 * s }]} numberOfLines={1} adjustsFontSizeToFit>{subtitle}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: { position: 'absolute', backgroundColor: '#1C25400F' },
  card: { flex: 1, alignItems: 'center', borderWidth: 1.5, overflow: 'hidden' },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { color: theme.text, fontWeight: '800' },
  subtitle: { color: theme.muted, fontWeight: '500' },
});
