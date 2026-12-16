import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '../theme/colors';

// Simple navy line icons drawn on a 24x24 grid.
const stroke = { stroke: colors.text, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };

export function GlobeIcon({ size = 26 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="9" {...stroke} />
      <Ellipse cx="12" cy="12" rx="4" ry="9" {...stroke} />
      <Line x1="3.5" y1="9" x2="20.5" y2="9" {...stroke} />
      <Line x1="3.5" y1="15" x2="20.5" y2="15" {...stroke} />
    </Svg>
  );
}

export function GearIcon({ size = 24 }) {
  const teeth = Array.from({ length: 8 }, (_, index) => index * 45);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G>
        {teeth.map((angle) => (
          <Rect key={angle} x="10.5" y="1.8" width="3" height="4.5" rx="1" fill={colors.text} transform={`rotate(${angle} 12 12)`} />
        ))}
      </G>
      <Circle cx="12" cy="12" r="6.5" fill={colors.text} />
      <Circle cx="12" cy="12" r="2.6" fill={colors.well} />
    </Svg>
  );
}

const Slash = () => <Line x1="3.5" y1="3.5" x2="20.5" y2="20.5" stroke="#EE2B2B" strokeWidth={2.8} strokeLinecap="round" />;

export function SpeakerIcon({ size = 24, on = true }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 9.5 H7 L12.5 5 V19 L7 14.5 H3 Z" fill={colors.text} stroke={colors.text} strokeWidth={1.5} strokeLinejoin="round" />
      {on ? <Path d="M15.8 9 Q18 12 15.8 15 M18.6 6.5 Q22.4 12 18.6 17.5" {...stroke} /> : <Slash />}
    </Svg>
  );
}

export function MusicIcon({ size = 24, on = true }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9 17.5 V5.5 L19 3.5 V15.5 M9 8.5 L19 6.5" {...stroke} />
      <Ellipse cx="6.5" cy="17.5" rx="3" ry="2.4" fill={colors.text} />
      <Ellipse cx="16.5" cy="15.5" rx="3" ry="2.4" fill={colors.text} />
      {on ? null : <Slash />}
    </Svg>
  );
}

export function BackIcon({ size = 24 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M15 4 L7 12 L15 20" {...stroke} strokeWidth={3.6} />
    </Svg>
  );
}

export function PauseIcon({ size = 24 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="5" y="4" width="5" height="16" rx="1.5" fill={colors.text} />
      <Rect x="14" y="4" width="5" height="16" rx="1.5" fill={colors.text} />
    </Svg>
  );
}

export function VibrateIcon({ size = 24 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="7.5" y="4" width="9" height="16" rx="2" {...stroke} />
      <Path d="M4 9 V15 M20 9 V15 M1.5 10.5 V13.5 M22.5 10.5 V13.5" {...stroke} />
    </Svg>
  );
}
