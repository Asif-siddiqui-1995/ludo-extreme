import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

// Small square gold-rimmed button. With `checked` it acts as an on/off switch.
export default function IconButton({ label, icon, onPress, size, checked, disabled = false }) {
  const toggle = checked !== undefined;
  return (
    <Pressable
      accessibilityRole={toggle ? 'switch' : 'button'}
      accessibilityState={toggle ? { checked, disabled } : { disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size * 0.32 },
        checked === false && styles.off,
        pressed && { transform: [{ scale: 0.9 }] },
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: '#1769E0', borderWidth: 2, borderBottomWidth: 4, borderColor: colors.rim, borderBottomColor: colors.rimShade, alignItems: 'center', justifyContent: 'center' },
  off: { backgroundColor: '#3A4A73' },
});
