import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

// Small round button. With `checked` it acts as an on/off switch.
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
        { width: size, height: size, borderRadius: size / 2 },
        pressed && { transform: [{ scale: 0.9 }] },
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: colors.well, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
});
