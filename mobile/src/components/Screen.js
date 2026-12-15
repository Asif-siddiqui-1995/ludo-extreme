import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Backdrop from './Backdrop';
import IconButton from './IconButton';
import PrimaryButton from './PrimaryButton';
import RibbonTitle from './RibbonTitle';
import { BackIcon } from './HomeIcons';
import { colors } from '../theme/colors';
import { screenScale } from '../theme/scale';

export function useScale() {
  const { width, height } = useWindowDimensions();
  return screenScale(width, height);
}

// Every menu screen: the spotlit stage, optional header with a back button
// and the title on a ribbon, and scale-aware padding. `focus` is where the
// light rays meet, as a share of the height.
export default function Screen({ children, style, title, subtitle, onBack, focus = 0.3 }) {
  const { width, height } = useWindowDimensions();
  const s = screenScale(width, height);
  const hasHeader = Boolean(title || onBack);
  return (
    <View style={styles.root}>
      <Backdrop width={width} height={height + 80} focusY={height * focus} />
      <SafeAreaView style={styles.safe}>
        {hasHeader ? (
          <View style={[styles.header, { paddingHorizontal: 14 * s, paddingTop: 8 * s }]}>
            {onBack
              ? <IconButton label="Back" onPress={onBack} size={44 * s} icon={<BackIcon size={24 * s} />} />
              : <View style={{ width: 44 * s }} />}
            <View style={styles.headerText}>
              {title ? <RibbonTitle title={title} s={s} /> : null}
              {subtitle ? <Text style={[styles.subtitle, { fontSize: 13 * s, marginTop: 4 * s }]} numberOfLines={1}>{subtitle}</Text> : null}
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

// Navy panel in a gold frame; `highlighted` makes the frame stronger.
export function Card({ children, style, highlighted = false }) {
  const s = useScale();
  return (
    <View style={[styles.card, { borderRadius: 20 * s, padding: 14 * s }, highlighted && styles.cardHighlighted, style]}>
      {children}
    </View>
  );
}

// Gold heading with a line on each side.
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

// A row of compact option buttons; the chosen one is gold.
export function ChoiceRow({ options, value, onChange, format = String }) {
  const s = useScale();
  return (
    <View style={[styles.choiceRow, { gap: 8 * s }]}>
      {options.map((option) => (
        <PrimaryButton
          key={String(option)}
          compact
          title={format(option)}
          tone={value === option ? 'gold' : 'surface'}
          selected={value === option}
          style={styles.choice}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A1C57' },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerText: { flex: 1, alignItems: 'center' },
  subtitle: { color: '#FFFFFF', fontWeight: '800', textShadowColor: colors.ink, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  container: { flex: 1 },
  card: { backgroundColor: colors.panel, borderWidth: 2, borderBottomWidth: 5, borderColor: colors.rim, borderBottomColor: colors.rimShade },
  cardHighlighted: { borderColor: colors.gold, borderWidth: 3, borderBottomWidth: 6, borderBottomColor: colors.rimShade },
  sectionRow: { flexDirection: 'row', alignItems: 'center' },
  sectionLine: { flex: 1, height: 2, borderRadius: 1, backgroundColor: '#FFE08A55' },
  section: { color: colors.gold, fontWeight: '900', letterSpacing: 1.2, textTransform: 'uppercase' },
  choiceRow: { flexDirection: 'row' },
  choice: { flex: 1 },
});
