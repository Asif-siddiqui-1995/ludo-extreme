import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { PANEL_HEIGHT } from '../theme/scale';
import Dice3D from './Dice3D';
import { RobotArt } from './HomeArt';
import { BOARD_COLORS } from './LudoBoard';

const TUMBLE_MS = 650;
// Each step of the tumble redraws the die on the CPU. Thirty a second looks the
// same at this speed and leaves time for the rest, also on 90 and 120 Hz screens.
const TUMBLE_FRAME_MS = 1000 / 30;

// One and a half to two and a half turns about x and y, in a random direction.
function randomSpin() {
  const turns = () => (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random()) * 2 * Math.PI;
  return [turns(), turns(), (Math.random() - 0.5) * 2 * Math.PI];
}

// All sizes at scale 1; multiplied by the screen scale.
function makeStyles(s) {
  // The canvas is larger than the slot, so corners are not cut off mid-roll.
  const die = Math.round(68 * s);
  return {
    die,
    sheet: StyleSheet.create({
      empty: { width: 1 },
      // Just wide enough for the avatar and the dice: 54 + 8 + 56, plus padding and border.
      panel: {
        width: Math.ceil(118 * s + 16 * s + 2 * Math.max(2, 3 * s)),
        height: Math.round(PANEL_HEIGHT * s),
        backgroundColor: '#0B2263EB',
        borderRadius: 16 * s,
        borderWidth: Math.max(2, 3 * s),
        borderColor: '#FFE08A66',
        paddingHorizontal: 8 * s,
        paddingVertical: 7 * s,
        justifyContent: 'space-between',
      },
      panelActive: { borderColor: '#FFC928', backgroundColor: '#13368A' },
      row: { flexDirection: 'row', alignItems: 'center', gap: 8 * s },
      rowMirrored: { flexDirection: 'row-reverse' },
      avatar: {
        width: 54 * s, height: 54 * s, borderRadius: 12 * s, alignItems: 'center', justifyContent: 'center',
        borderWidth: Math.max(2, 3 * s), borderColor: '#FFFFFF66',
      },
      avatarActive: { borderColor: '#7CFF6B' },
      avatarText: { color: '#FFFFFF', fontSize: 24 * s, fontWeight: '900', textShadowColor: '#0007', textShadowRadius: 3 },
      diceSlot: {
        width: 56 * s, height: 56 * s, borderRadius: 12 * s, borderWidth: 2, borderColor: '#FFFFFF30',
        backgroundColor: '#FFFFFF12', alignItems: 'center', justifyContent: 'center',
      },
      dieIdle: { opacity: 0.6 },
      diceShadow: {
        position: 'absolute', top: 8 * s, width: 44 * s, height: 44 * s, borderRadius: 13 * s, backgroundColor: '#000000',
      },
      infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 * s },
      name: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 * s, flexShrink: 1 },
    }),
  };
}

// Shows the current player's dice (pulsing when it is yours to roll) and keeps
// the last roll visible on the panel of whoever rolled it.
function DiceBox({ visible, highlighted, value, rollKey, canRoll, onRoll, color, ui }) {
  const lift = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const seenKey = useRef(rollKey);
  // While rolling: { progress, spin }. The die turns in 3D, so it is redrawn
  // at TUMBLE_FRAME_MS; the bounce runs on the native driver at full speed.
  const [tumble, setTumble] = useState(null);
  const bounce = ui.die * 0.36;

  // A layout effect, so the result is never painted before the roll starts.
  useLayoutEffect(() => {
    if (!rollKey || rollKey === seenKey.current) return undefined;
    seenKey.current = rollKey;
    const spin = randomSpin();
    const start = Date.now();
    let frame;
    let due = 0; // when the next redraw should happen, in ms since the start
    const tick = () => {
      const now = Date.now() - start;
      const elapsed = now / TUMBLE_MS;
      if (elapsed >= 1) {
        setTumble(null);
        return;
      }
      if (now >= due) {
        due = Math.max(due + TUMBLE_FRAME_MS, now);
        setTumble({ progress: 1 - (1 - elapsed) ** 3, spin });
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    lift.setValue(0);
    // Bounces land at 340 ms and 580 ms, in time with the dice sound.
    const hop = Animated.sequence([
      Animated.timing(lift, { toValue: -bounce, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(lift, { toValue: 0, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(lift, { toValue: -bounce * 0.35, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(lift, { toValue: 0, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]);
    hop.start();
    return () => {
      cancelAnimationFrame(frame);
      hop.stop();
      lift.setValue(0);
      setTumble(null);
    };
  }, [rollKey, lift, bounce]);

  useEffect(() => {
    if (!canRoll) {
      pulse.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.12, duration: 420, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 420, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [canRoll, pulse]);

  // The shadow stays on the table and shrinks as the die leaves it.
  const shadowScale = lift.interpolate({ inputRange: [-bounce, 0], outputRange: [0.6, 1] });
  const shadowOpacity = lift.interpolate({ inputRange: [-bounce, 0], outputRange: [0.15, 0.4] });
  const idle = !highlighted && !tumble;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={canRoll ? 'Roll dice' : value ? `Dice shows ${value}` : 'Dice'}
      disabled={!canRoll}
      onPress={onRoll}
      hitSlop={8}
      style={[ui.sheet.diceSlot, highlighted && { borderColor: color, backgroundColor: '#FFFFFF22' }]}
    >
      {visible ? (
        <>
          <Animated.View style={[ui.sheet.diceShadow, { opacity: shadowOpacity, transform: [{ scale: shadowScale }] }]} />
          <Animated.View style={[idle && ui.sheet.dieIdle, { transform: [{ translateY: lift }, { scale: pulse }] }]}>
            <Dice3D size={ui.die} value={value} progress={tumble?.progress} spin={tumble?.spin} />
          </Animated.View>
        </>
      ) : null}
    </Pressable>
  );
}

// Takes plain values rather than the player object, which is new after every
// action, so only the panels that really change are rendered again.
function PlayerPanel({ name, playerColor, isBot, corner, maxWidth, scale = 1, isCurrent, isYou, rolled, rollKey, canRoll, onRoll }) {
  const ui = useMemo(() => makeStyles(scale), [scale]);
  if (!playerColor) return <View style={ui.sheet.empty} />;
  const color = BOARD_COLORS[playerColor];
  const mirrored = corner.endsWith('Right');

  return (
    <View style={[ui.sheet.panel, { maxWidth }, isCurrent && ui.sheet.panelActive]}>
      <View style={[ui.sheet.row, mirrored && ui.sheet.rowMirrored]}>
        <View style={[ui.sheet.avatar, { backgroundColor: color }, isCurrent && ui.sheet.avatarActive]}>
          {isBot
            ? <RobotArt height={36 * scale} />
            : <Text style={ui.sheet.avatarText}>{name.slice(0, 1).toUpperCase()}</Text>}
        </View>
        <DiceBox
          visible={isCurrent || rolled !== null}
          highlighted={isCurrent}
          value={rolled}
          rollKey={rollKey}
          canRoll={canRoll}
          onRoll={onRoll}
          color={color}
          ui={ui}
        />
      </View>
      <View style={[ui.sheet.infoRow, mirrored && ui.sheet.rowMirrored]}>
        <Text style={ui.sheet.name} numberOfLines={1}>{isYou ? 'You' : name}</Text>
      </View>
    </View>
  );
}

export default memo(PlayerPanel);
