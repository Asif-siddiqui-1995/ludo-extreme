import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, Polygon } from 'react-native-svg';
import { Crown } from '../components/Celebration';
import Dice3D from '../components/Dice3D';
import Pin, { PinRing, pinGradients } from '../components/Pin';
import PrimaryButton from '../components/PrimaryButton';
import Screen, { useScale } from '../components/Screen';
import { colors } from '../theme/colors';

const Picture = ({ size, children }) => (
  <Svg width={size} height={size} viewBox="0 0 60 60"><Defs>{pinGradients()}</Defs>{children}</Svg>
);

const RULES = [
  {
    title: 'Start',
    text: 'Roll a 6 to release a token onto your start square.',
    tint: '#118A38',
    picture: (size) => <Dice3D size={size} value={6} />,
  },
  {
    title: 'Bonus rolls',
    text: 'Rolling a 6, capturing a token, or bringing a token home earns another roll. After two 6s in a row, the next roll is never a 6.',
    tint: '#1560D2',
    picture: (size) => (
      <View style={{ width: size, height: size }}>
        <View style={{ position: 'absolute', left: 0, top: 0 }}><Dice3D size={size * 0.68} value={6} /></View>
        <View style={{ position: 'absolute', right: 0, bottom: 0 }}><Dice3D size={size * 0.68} value={6} /></View>
      </View>
    ),
  },
  {
    title: 'Captures',
    text: 'A token is only knocked out when an opponent lands exactly on its square. It runs back to its base and must roll a 6 to come out again.',
    tint: '#C8121D',
    picture: (size) => (
      <Picture size={size}>
        <PinRing x={36} y={48} r={9} />
        <Pin x={20} y={52} r={11} color="blue" />
        <Pin x={42} y={46} r={11} color="red" />
      </Picture>
    ),
  },
  {
    title: 'One per square',
    text: 'Two of your own tokens can never be on the same square. The dice avoids numbers that would put them together.',
    tint: '#6B35D6',
    picture: (size) => (
      <Picture size={size}>
        <PinRing x={30} y={48} r={10} />
        <Pin x={30} y={50} r={13} color="green" />
      </Picture>
    ),
  },
  {
    title: 'Kill chance',
    text: 'If your token stops up to 17 squares in front of an opponent, their dice can line up the exact roll(s) to land on it: never on Easy, and more often on each harder level, even if they first need a 6 to come out of base. This works for you against them too. Tokens on the last 13 squares before their home lane are protected from this.',
    tint: '#E0620A',
    highlighted: true,
    picture: (size) => (
      <Picture size={size}>
        <Circle cx={30} cy={30} r={25} fill="#FFFFFF" stroke="#7A1420" strokeWidth={3} />
        <Circle cx={30} cy={30} r={15.5} fill="none" stroke="#E8202A" strokeWidth={7} />
        <Circle cx={30} cy={30} r={5} fill="#E8202A" />
        <Path d="M30 2 V14 M30 46 V58 M2 30 H14 M46 30 H58" stroke="#071638" strokeWidth={3.5} strokeLinecap="round" />
      </Picture>
    ),
  },
  {
    title: 'Safe squares',
    text: 'Start squares and star squares are safe: no captures there.',
    tint: '#D99A00',
    picture: (size) => (
      <Picture size={size}>
        <Polygon points="30,4 38,22 57,23.5 42.5,36 47,55 30,44.5 13,55 17.5,36 3,23.5 22,22" fill="#FFE784" stroke="#8A5600" strokeWidth={3} strokeLinejoin="round" />
      </Picture>
    ),
  },
  {
    title: 'Winning',
    text: 'You need the exact roll to move a token home. Bring all four home to win.',
    tint: '#118A38',
    picture: (size) => <Crown size={size} />,
  },
];

export default function RulesScreen({ navigation }) {
  const s = useScale();
  return (
    <Screen title="How to Play" onBack={() => navigation.goBack()}>
      <ScrollView style={styles.scroll} contentContainerStyle={{ gap: 12 * s, paddingBottom: 16 * s }} showsVerticalScrollIndicator={false}>
        {RULES.map(({ title, text, tint, highlighted, picture }, index) => (
          <View key={title} style={[styles.card, { borderRadius: 20 * s, padding: 12 * s }, highlighted && styles.cardHighlighted]}>
            <View style={[styles.picture, { width: 70 * s, height: 70 * s, borderRadius: 18 * s, marginRight: 12 * s, backgroundColor: tint }]}>
              {picture(54 * s)}
            </View>
            <View style={styles.text}>
              <Text style={[styles.title, { fontSize: 16 * s }]}>{index + 1}. {title}</Text>
              <Text style={[styles.rule, { fontSize: 14 * s, lineHeight: 20 * s }]}>{text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <PrimaryButton title="Got It" onPress={() => navigation.goBack()} style={{ marginTop: 8 * s }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  card: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.panel, borderWidth: 2, borderBottomWidth: 5, borderColor: colors.rim, borderBottomColor: colors.rimShade },
  cardHighlighted: { backgroundColor: '#2A1C6BF0' },
  picture: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.rim },
  text: { flex: 1 },
  title: { color: colors.gold, fontWeight: '900', marginBottom: 3, letterSpacing: 0.4 },
  rule: { color: '#E4ECFF', fontWeight: '600' },
});
