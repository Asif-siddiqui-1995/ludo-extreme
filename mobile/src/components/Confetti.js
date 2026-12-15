import React, { memo, useEffect, useMemo } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

export const CONFETTI_COLORS = ['#F3232C', '#00A650', '#FFDC00', '#1683B2', '#FFFFFF', '#FFC928'];

// Paper confetti falling over the whole area. maxDelay spreads out the start.
function Confetti({ width, height, count = 28, maxDelay = 2400 }) {
  const pieces = useMemo(
    () => Array.from({ length: count }, (_, index) => ({
      x: Math.random() * width,
      size: 6 + Math.random() * 8,
      delay: Math.random() * maxDelay,
      duration: 2600 + Math.random() * 2000,
      drift: (Math.random() - 0.5) * 80,
      color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      progress: new Animated.Value(0),
    })),
    [width, count, maxDelay],
  );

  useEffect(() => {
    const loops = pieces.map((piece) => Animated.loop(
      Animated.sequence([
        Animated.delay(piece.delay),
        Animated.timing(piece.progress, { toValue: 1, duration: piece.duration, easing: Easing.linear, useNativeDriver: true }),
      ]),
    ));
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [pieces]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((piece, index) => (
        <Animated.View
          key={index}
          style={{
            position: 'absolute',
            left: piece.x,
            top: -20,
            width: piece.size,
            height: piece.size * 0.55,
            borderRadius: 2,
            backgroundColor: piece.color,
            transform: [
              { translateY: piece.progress.interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
              { translateX: piece.progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, piece.drift, 0] }) },
              { rotate: piece.progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${index % 2 ? 540 : -540}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

export default memo(Confetti);
