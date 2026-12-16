import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RobotArt } from './HomeArt';
import { colors, onPlayerColor } from '../theme/colors';

// Round player picture: the first letter of the name, or a robot.
export default function Avatar({ size, name = '', color = colors.accent, isBot = false, style }) {
  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]}>
      {isBot
        ? <RobotArt height={size * 0.6} />
        : <Text allowFontScaling={false} style={[styles.letter, { fontSize: size * 0.46, color: onPlayerColor(color) }]}>{name.slice(0, 1).toUpperCase()}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontWeight: '900' },
});
