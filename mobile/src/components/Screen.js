import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Backdrop from './Backdrop';
import IconButton from './IconButton';
import PrimaryButton from './PrimaryButton';
import { BackIcon } from './HomeIcons';
import { colors } from '../theme/colors';
import { screenScale } from '../theme/scale';

export function useScale() {
  const { width, height } = useWindowDimensions();
  return screenScale(width, height);
}

// Every menu screen: the pale page, an optional header with a back button and
// title, and scale-aware padding.
export default function Screen({ children, style, title, subtitle, onBack }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = screenScale(width, height);
  const hasHeader = Boolean(title || onBack);
  return (
    <View style={styles.root}>
      <Backdrop width={width} height={height} s={s} bottomInset={insets.bottom} />
      <SafeAreaView style={styles.safe}>
        {hasHeader ? (
          <View style={[styles.header, { paddingHorizontal: 14 * s, paddingTop: 8 * s }]}>
            {onBack
              ? <IconButton label="Back" onPress={onBack} size={44 * s} icon={<BackIcon size={24 * s} />} />
              : <View style={{ width: 44 * s }} />}
            <View style={styles.headerText}>
              {title ? <Text accessibilityRole="header" allowFontScaling={false} style={[styles.title, { fontSize: 22 * s }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text> : null}
              {subtitle ? <Text style={[styles.subtitle, { fontSize: 13 * s, marginTop: 2 * s }]} numberOfLines={1}>{subtitle}</Text> : null}
            </View>
            <View style={{ width: 44 * s }} />
          </View>
        ) : null}
        <View style={[styles.container, { paddingHorizontal: 18 * s, paddingBottom: 16 * s, paddingTop: hasHeader ? 12 * s : 20 * s }, style]}>
          {children}
        </View>
      </SafeAreaView>
    </View>
  );
}

// White panel; `highlighted` makes it pale purple.
export function Card({ children, style, highlighted = false }) {
  const s = useScale();
  return (
    <View style={[styles.card, { borderRadius: 20 * s, padding: 14 * s }, highlighted && styles.cardHighlighted, style]}>
      {children}
    </View>
  );
}

// Heading with a line on each side.
export function SectionLabel({ children, style }) {
  const s = useScale();
  return (
    <View style={[styles.sectionRow, { gap: 10 * s, marginBottom: 10 * s }]}>
      <View style={styles.sectionLine} />
      <Text style={[styles.section, { fontSize: 13 * s }, style]}>{children}</Text>
      <View style={styles.sectionLine} />
    </View>
  );
}

// A row of compact option buttons; the chosen one is purple.
export function ChoiceRow({ options, value, onChange, format = String }) {
  const s = useScale();
  return (
    <View style={[styles.choiceRow, { gap: 8 * s }]}>
      {options.map((option) => (
        <PrimaryButton
          key={String(option)}
          compact
          title={format(option)}
          tone={value === option ? 'selected' : 'surface'}
          selected={value === option}
          style={styles.choice}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerText: { flex: 1, alignItems: 'center' },
  title: { color: colors.text, fontWeight: '900' },
  subtitle: { color: colors.muted, fontWeight: '600' },
  container: { flex: 1 },
  card: { backgroundColor: colors.surface, borderWidth: 1.5, borderBottomWidth: 4, borderColor: colors.border, borderBottomColor: colors.edge },
  cardHighlighted: { backgroundColor: colors.accentSoft, borderColor: '#D5C2FD', borderBottomColor: '#C5AEF8' },
  sectionRow: { flexDirection: 'row', alignItems: 'center' },
  sectionLine: { flex: 1, height: 1.5, borderRadius: 1, backgroundColor: colors.border },
  section: { color: colors.text, fontWeight: '800' },
  choiceRow: { flexDirection: 'row' },
  choice: { flex: 1 },
});
