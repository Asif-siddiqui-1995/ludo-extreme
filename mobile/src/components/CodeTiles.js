import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

// A room code as ivory letter tiles, with empty wells for missing letters.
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
              letter && [styles.filled, { borderBottomWidth: size * 0.12 }],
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
  tile: { backgroundColor: colors.ink, borderWidth: 2, borderColor: '#FFE08A66', alignItems: 'center', justifyContent: 'center' },
  filled: { backgroundColor: '#FFF8E3', borderColor: '#D9C79A', borderBottomColor: '#B59B5C' },
  active: { borderColor: colors.gold, borderWidth: 3 },
  letter: { color: '#26314F', fontWeight: '900' },
});
