import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

// One labelled on/off switch, used on the Settings screen and the in-game
// panel. The whole row can be tapped.
export default function ToggleRow({ label, hint, icon, value, onChange, s = 1, last = false }) {
  const slide = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(slide, { toValue: value ? 1 : 0, speed: 30, bounciness: 6, useNativeDriver: true }).start();
  }, [slide, value]);
  const translateX = slide.interpolate({ inputRange: [0, 1], outputRange: [0, 30 * s] });

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      onPress={() => onChange(!value)}
      style={[styles.row, { paddingVertical: 10 * s }, !last && styles.rowDivider]}
    >
      {icon ? <View style={[styles.icon, { width: 42 * s, height: 42 * s, borderRadius: 13 * s, marginRight: 12 * s }, !value && styles.iconOff]}>{icon}</View> : null}
      <View style={styles.text}>
        <Text style={[styles.label, { fontSize: 16 * s }]}>{label}</Text>
        {hint ? <Text style={[styles.hint, { fontSize: 12 * s }]}>{hint}</Text> : null}
      </View>
      <View style={[styles.track, { width: 64 * s, height: 34 * s, borderRadius: 17 * s }, value && styles.trackOn]}>
        <Text allowFontScaling={false} style={[styles.state, { fontSize: 11 * s }, value ? { left: 9 * s } : { right: 8 * s }]}>{value ? 'ON' : 'OFF'}</Text>
        <Animated.View style={[styles.knob, { width: 28 * s, height: 28 * s, borderRadius: 14 * s, left: 1 * s, transform: [{ translateX }] }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#FFE08A33' },
  icon: { backgroundColor: '#1769E0', borderWidth: 2, borderColor: colors.rim, alignItems: 'center', justifyContent: 'center' },
  iconOff: { backgroundColor: '#3A4A73' },
  text: { flex: 1, paddingRight: 10 },
  label: { color: colors.text, fontWeight: '900' },
  hint: { color: colors.muted, fontWeight: '600', marginTop: 2 },
  track: { backgroundColor: '#3A4A73', borderWidth: 2, borderColor: colors.rim, justifyContent: 'center' },
  trackOn: { backgroundColor: '#159A41' },
  state: { position: 'absolute', color: '#FFFFFF', fontWeight: '900' },
  knob: { position: 'absolute', backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: colors.rimShade },
});
