import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

// A big picture button for the home screen: a glossy colored tile on a thick
// base that sinks when pressed, with a name plate along the bottom.
export default function ModeCard({ id, title, subtitle, colors: [light, mid, dark], art, width, height, scale: s, onPress }) {
  const press = useRef(new Animated.Value(0)).current;
  const depth = Math.round(7 * s);
  const radius = 20 * s;
  const plate = 43 * s;
  const animate = (toValue) => Animated.spring(press, { toValue, speed: 40, bounciness: 6, useNativeDriver: true }).start();
  const translateY = press.interpolate({ inputRange: [0, 1], outputRange: [0, depth - 1] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      onPressIn={() => animate(1)}
      onPressOut={() => animate(0)}
      style={{ width, height: height + depth }}
    >
      <View style={[styles.base, { top: depth, height, borderRadius: radius, backgroundColor: dark }]} />
      <Animated.View style={{ width, height, transform: [{ translateY }] }}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={`card-${id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={light} />
              <Stop offset="1" stopColor={mid} />
            </LinearGradient>
            <RadialGradient id={`glow-${id}`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.6} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={1.5} y={1.5} width={width - 3} height={height - 3} rx={radius - 1.5} fill={`url(#card-${id})`} stroke="#FFE08A" strokeWidth={3} />
          <Ellipse cx={width / 2} cy={(height - plate) / 2 + 4 * s} rx={width * 0.46} ry={(height - plate) * 0.6} fill={`url(#glow-${id})`} />
          <Path
            d={`M6 ${radius} Q6 6 ${radius} 6 H${width - radius} Q${width - 6} 6 ${width - 6} ${radius} V${height * 0.2} Q${width / 2} ${height * 0.34} 6 ${height * 0.2} Z`}
            fill="#FFFFFF"
            opacity={0.18}
          />
          <Path
            d={`M3 ${height - plate} H${width - 3} V${height - radius} Q${width - 3} ${height - 3} ${width - radius} ${height - 3} H${radius} Q3 ${height - 3} 3 ${height - radius} Z`}
            fill="#071638"
            opacity={0.5}
          />
        </Svg>
        <View style={[styles.art, { height: height - plate, paddingTop: 5 * s }]}>{art}</View>
        <View style={[styles.plate, { height: plate, paddingHorizontal: 6 * s }]}>
          <Text allowFontScaling={false} style={[styles.title, { fontSize: 17 * s }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
          <Text allowFontScaling={false} style={[styles.subtitle, { fontSize: 11 * s }]} numberOfLines={1} adjustsFontSizeToFit>{subtitle}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { position: 'absolute', left: 0, right: 0 },
  art: { alignItems: 'center', justifyContent: 'center' },
  plate: { alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFFFFF', fontWeight: '900', letterSpacing: 0.5, textShadowColor: '#0009', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  subtitle: { color: '#FFFFFFE0', fontWeight: '700' },
});
