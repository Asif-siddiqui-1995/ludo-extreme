import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Screen, { useScale } from '../components/Screen';
import HomeEmblem from '../components/HomeEmblem';
import LogoTitle from '../components/LogoTitle';
import { playerColors } from '../theme/colors';

const DOT_COLORS = ['red', 'green', 'yellow', 'blue'];

export default function SplashScreen({ navigation }) {
  const s = useScale();
  const pop = useRef(new Animated.Value(0)).current;
  const dots = useRef(DOT_COLORS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, speed: 8, bounciness: 12, useNativeDriver: true }).start();
    const bounce = Animated.loop(Animated.stagger(120, dots.map((dot) => Animated.sequence([
      Animated.timing(dot, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(dot, { toValue: 0, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]))));
    bounce.start();
    const timer = setTimeout(() => navigation.replace('Home'), 1600);
    return () => {
      bounce.stop();
      clearTimeout(timer);
    };
  }, [navigation, pop, dots]);

  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });

  return (
    <Screen style={styles.center} focus={0.45}>
      <Animated.View style={[styles.center, { opacity: pop, transform: [{ scale }] }]}>
        <HomeEmblem size={290 * s} />
        <View style={{ height: 12 * s }} />
        <LogoTitle s={s} />
      </Animated.View>
      <View style={[styles.dots, { bottom: 70 * s, gap: 12 * s }]}>
        {DOT_COLORS.map((color, index) => (
          <Animated.View
            key={color}
            style={{
              width: 14 * s,
              height: 14 * s,
              borderRadius: 7 * s,
              backgroundColor: playerColors[color],
              borderWidth: 2,
              borderColor: '#FFFFFF',
              transform: [{ translateY: dots[index].interpolate({ inputRange: [0, 1], outputRange: [0, -12 * s] }) }],
            }}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', alignSelf: 'center', flexDirection: 'row' },
});
