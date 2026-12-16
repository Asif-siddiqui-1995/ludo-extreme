import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import GradientFill from '../GradientFill';

// A pale rounded card: picture, name and description, and an arrow.
export default function HomeCard({ id, title, subtitle, colors: [light, deep, border, arrow], art, width, height, scale: s, onPress }) {
  const press = useRef(new Animated.Value(0)).current;
  const animate = (toValue) => Animated.spring(press, { toValue, speed: 40, bounciness: 6, useNativeDriver: true }).start();
  const scale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] });
  const radius = 20 * s;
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
        <View style={[styles.card, { borderRadius: radius, borderColor: border, paddingLeft: 9 * s, paddingRight: 9 * s }]}>
          <GradientFill id={`home-card-${id}`} from={light} to={deep} />
          <View>{art}</View>
          <View style={[styles.text, { marginLeft: 7 * s, marginRight: 2 * s }]}>
            <Text allowFontScaling={false} style={[styles.title, { fontSize: 12.2 * s, lineHeight: 18 * s }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
            <Text allowFontScaling={false} style={[styles.subtitle, { fontSize: 10.5 * s, lineHeight: 14 * s, marginTop: 3 * s }]} numberOfLines={2}>{subtitle}</Text>
          </View>
          <View>
            <Svg width={8 * s} height={14 * s} viewBox="0 0 8 14">
              <Path d="M1.5 1.5 L6.5 7 L1.5 12.5" stroke={arrow} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: { position: 'absolute', backgroundColor: '#1C25400F' },
  card: { flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, overflow: 'hidden' },
  text: { flex: 1 },
  title: { color: '#1C2540', fontWeight: '800', letterSpacing: -0.2 },
  subtitle: { color: '#4C5468', fontWeight: '500' },
});
