import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

// A room code as white letter tiles, with empty wells for missing letters.
// `active` is the index of the tile being typed, if any.
export default function CodeTiles({ code, length = code.length, size, active = -1 }) {
  return (
    <View style={[styles.row, { gap: size * 0.14 }]}>
      {Array.from({ length }, (_, index) => {
        const letter = code[index];
        return (
          <View
            key={index}
            style={[
              styles.tile,
              { width: size, height: size * 1.2, borderRadius: size * 0.22 },
              letter && [styles.filled, { borderBottomWidth: size * 0.1 }],
              index === active && styles.active,
            ]}
          >
            <Text allowFontScaling={false} style={[styles.letter, { fontSize: size * 0.62 }]}>{letter || ''}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  tile: { backgroundColor: colors.well, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  filled: { backgroundColor: colors.surface, borderColor: '#C5AEF8' },
  active: { borderColor: colors.accent, borderWidth: 3 },
  letter: { color: colors.text, fontWeight: '900' },
});
