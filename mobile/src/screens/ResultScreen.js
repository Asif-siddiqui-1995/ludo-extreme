import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import Screen, { useScale } from '../components/Screen';
import PrimaryButton from '../components/PrimaryButton';
import Confetti from '../components/Confetti';
import { colors, playerColors } from '../theme/colors';

function Trophy({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="cup" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF3A6" />
          <Stop offset="0.45" stopColor="#FFC928" />
          <Stop offset="1" stopColor="#D98A00" />
        </LinearGradient>
      </Defs>
      <Path d="M24 18 H12 C12 36 20 44 32 46" stroke="#D98A00" strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d="M76 18 H88 C88 36 80 44 68 46" stroke="#D98A00" strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d="M24 12 H76 V30 C76 50 64 60 50 60 C36 60 24 50 24 30 Z" fill="url(#cup)" stroke="#8A5600" strokeWidth={2.5} />
      <Path d="M33 18 V30 C33 40 38 47 44 50" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={4} fill="none" strokeLinecap="round" />
      <Rect x={44} y={60} width={12} height={14} fill="#FFC928" stroke="#8A5600" strokeWidth={2} />
      <Rect x={30} y={74} width={40} height={12} rx={3} fill="url(#cup)" stroke="#8A5600" strokeWidth={2.5} />
      <Path d="M50 22 L53.5 29 L61 30 L55.5 35 L57 42.5 L50 39 L43 42.5 L44.5 35 L39 30 L46.5 29 Z" fill="#FFFFFF" opacity={0.9} />
    </Svg>
  );
}

export default function ResultScreen({ navigation, route }) {
  const s = useScale();
  const { width, height } = useWindowDimensions();
  const { winnerName = 'Winner', winnerColor, replay } = route.params || {};
  const pop = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pop, float]);

  const winnerTint = playerColors[winnerColor] || colors.gold;

  return (
    <Screen focus={0.3}>
      <Confetti width={width} height={height} />
      <View style={styles.result}>
        <Animated.View
          style={{
            transform: [
              { scale: pop },
              { translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -10 * s] }) },
            ],
          }}
        >
          <View style={[styles.glow, { width: 190 * s, height: 190 * s, borderRadius: 95 * s }]}>
            <Trophy size={150 * s} />
          </View>
        </Animated.View>
        <Text style={[styles.kicker, { fontSize: 14 * s, marginTop: 18 * s }]}>MATCH COMPLETE</Text>
        <View style={[styles.namePlate, { borderRadius: 18 * s, paddingHorizontal: 22 * s, paddingVertical: 10 * s, marginTop: 10 * s, backgroundColor: winnerTint }]}>
          <Text style={[styles.winner, { fontSize: 30 * s }, winnerColor === 'yellow' && { color: '#3A2600', textShadowColor: 'transparent' }]} numberOfLines={2}>
            {winnerName.toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.wins, { fontSize: 40 * s, letterSpacing: 6 * s }]}>WINS!</Text>
      </View>
      <View style={{ gap: 12 * s }}>
        {replay ? <PrimaryButton title="Play Again" onPress={() => navigation.replace('Game', replay)} /> : null}
        <PrimaryButton title="Return Home" tone="blue" onPress={() => navigation.popToTop()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  result: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glow: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B226399', borderWidth: 4, borderBottomWidth: 8, borderColor: colors.rim, borderBottomColor: colors.rimShade },
  kicker: { color: colors.gold, fontWeight: '900', letterSpacing: 3 },
  namePlate: { borderWidth: 3, borderBottomWidth: 6, borderColor: colors.rim, borderBottomColor: colors.rimShade, maxWidth: '90%' },
  winner: { color: '#FFFFFF', fontWeight: '900', textAlign: 'center', textShadowColor: '#0007', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  wins: { color: colors.gold, fontWeight: '900', marginTop: 8, textShadowColor: colors.shadowText, textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 1 },
});
