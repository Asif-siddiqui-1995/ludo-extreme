import React from 'react';
import { Circle, G, LinearGradient, Path, Stop } from 'react-native-svg';

// [top, bottom, outline] of the colored circle in the pin's head.
const HEAD_SHADES = {
  red: ['#F0333B', '#B3121B', '#4A070B'],
  green: ['#0FB45C', '#04713A', '#033A1E'],
  yellow: ['#FFE63A', '#E3B900', '#5E4A00'],
  blue: ['#35ADE6', '#1276A6', '#06344A'],
};
const RING = '#7A1420';

// Gradients for the pins; place inside <Defs>. Call as a function, because
// react-native-svg only registers gradients that are direct children. Pass a
// color when the Svg holds pins of that color only.
export function pinGradients(only) {
  const shades = Object.entries(HEAD_SHADES).filter(([color]) => !only || color === only);
  return [
    <LinearGradient key="pin-silver" id="pin-silver" x1="0" y1="0.1" x2="1" y2="0.5">
      <Stop offset="0" stopColor="#FFFFFF" />
      <Stop offset="0.5" stopColor="#F1F3F5" />
      <Stop offset="1" stopColor="#A9B0B7" />
    </LinearGradient>,
    ...shades.map(([color, [top, bottom]]) => (
      <LinearGradient key={color} id={`pin-${color}`} x1="0.3" y1="0" x2="0.7" y2="1">
        <Stop offset="0" stopColor={top} />
        <Stop offset="1" stopColor={bottom} />
      </LinearGradient>
    )),
  ];
}

// Target mark a pin stands on.
export function PinRing({ x, y, r, fill = '#FFFFFF' }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={fill} stroke="#3A0A10" strokeWidth={r * 0.07} />
      <Circle cx={x} cy={y} r={r * 0.68} fill="none" stroke={RING} strokeWidth={r * 0.3} />
    </G>
  );
}

// Silver teardrop map pin with its tip at (x, y).
export default function Pin({ x, y, r, color }) {
  const R = r * 1.25;
  const headY = y - R * 1.45;
  const drop = (dx, dy) => {
    const cx = x + dx;
    const top = headY + dy;
    const tip = y + dy;
    return `M ${cx} ${tip} C ${cx - R * 0.14} ${tip - R * 0.5} ${cx - R} ${top + R * 0.62} ${cx - R} ${top}`
      + ` A ${R} ${R} 0 0 1 ${cx + R} ${top} C ${cx + R} ${top + R * 0.62} ${cx + R * 0.14} ${tip - R * 0.5} ${cx} ${tip} Z`;
  };
  return (
    <G>
      <Path d={drop(R * 0.12, R * 0.08)} fill="#000000" opacity={0.25} />
      <Path d={drop(0, 0)} fill="url(#pin-silver)" stroke="#6B737B" strokeWidth={R * 0.06} strokeLinejoin="round" />
      <Circle cx={x} cy={headY} r={R * 0.64} fill={`url(#pin-${color})`} stroke={HEAD_SHADES[color][2]} strokeWidth={R * 0.07} />
    </G>
  );
}
