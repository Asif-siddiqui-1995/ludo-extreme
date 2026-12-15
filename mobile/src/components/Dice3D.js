import React, { memo, useMemo } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { DICE_EXTENT, dicePose, projectDice } from '../game/diceGeometry';

const VIEW_BOX = `${-DICE_EXTENT} ${-DICE_EXTENT} ${2 * DICE_EXTENT} ${2 * DICE_EXTENT}`;

// An ivory die with rounded edges and recessed pips. Without a value it shows
// a faded 6, meaning "not rolled yet". `size` is the canvas, which leaves room for any rotation.
function Dice3D({ size, value, progress = 1, spin }) {
  const { body, bodyStroke, faces } = useMemo(
    () => projectDice(dicePose(value || 6, progress, spin)),
    [value, progress, spin],
  );
  return (
    <Svg width={size} height={size} viewBox={VIEW_BOX} pointerEvents="none">
      <Defs>
        <LinearGradient id="dice-body" gradientUnits="userSpaceOnUse" x1={-0.9} y1={-1.2} x2={0.9} y2={1.2}>
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.5" stopColor="#EBE4D3" />
          <Stop offset="1" stopColor="#9C8F76" />
        </LinearGradient>
      </Defs>
      <Path d={body} fill="none" stroke="#5E5442" strokeWidth={bodyStroke + 0.05} strokeLinejoin="round" />
      <Path d={body} fill="url(#dice-body)" stroke="url(#dice-body)" strokeWidth={bodyStroke} strokeLinejoin="round" />
      {faces.map((face) => (
        <G key={face.value}>
          <Path d={face.outline} fill={face.fill} />
          <Path d={face.pipLips} fill="#FFFFFF" opacity={0.9} />
          <Path d={face.pips} fill="#1B1B1F" opacity={value ? 1 : 0.25} />
        </G>
      ))}
    </Svg>
  );
}

export default memo(Dice3D);
