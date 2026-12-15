import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RobotArt } from './HomeArt';
import { colors } from '../theme/colors';

// Gold-framed player picture: the first letter of the name, or a robot.
export default function Avatar({ size, name = '', color = colors.primary, isBot = false, style }) {
  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: size * 0.28, borderWidth: Math.max(2, size * 0.06), backgroundColor: color }, style]}>
      {isBot
        ? <RobotArt height={size * 0.68} />
        : <Text allowFontScaling={false} style={[styles.letter, { fontSize: size * 0.46 }]}>{name.slice(0, 1).toUpperCase()}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center', borderColor: colors.gold },
  letter: { color: '#FFFFFF', fontWeight: '900', textShadowColor: '#0007', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
});
