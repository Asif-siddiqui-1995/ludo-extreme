import React from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

// Pictures for the home screen cards, on a 100 x 100 grid.
const Art = ({ size, children }) => <Svg width={size} height={size} viewBox="0 0 100 100">{children}</Svg>;
const Ground = ({ rx = 40, color }) => <Ellipse cx={50} cy={91} rx={rx} ry={5} fill={color} opacity={0.22} />;

export function GlobePicture({ size }) {
  return (
    <Art size={size}>
      <Defs>
        <RadialGradient id="home-globe" gradientUnits="userSpaceOnUse" cx={36} cy={30} r={66}>
          <Stop offset="0" stopColor="#4DB2FF" />
          <Stop offset="0.55" stopColor="#1B7FEA" />
          <Stop offset="1" stopColor="#0A4FB4" />
        </RadialGradient>
        <ClipPath id="home-globe-clip"><Circle cx={50} cy={47} r={43} /></ClipPath>
      </Defs>
      <Ground color="#0A4FB4" />
      <Circle cx={50} cy={47} r={43} fill="url(#home-globe)" />
      <G clipPath="url(#home-globe-clip)">
        <Path d="M6 36 C12 18 26 8 40 8 C44 12 40 15 44 18 C48 16 54 19 50 24 C45 26 46 31 41 33 C38 38 33 37 32 43 C35 48 29 47 26 43 C20 44 16 38 6 40 Z" fill="#62C94A" />
        <Path d="M30 54 C38 49 50 54 56 61 C55 69 48 72 46 80 C43 86 40 84 39 77 C38 68 29 64 30 54 Z" fill="#62C94A" />
        <Path d="M42 5 C50 2 60 5 58 11 C53 16 45 13 42 5 Z" fill="#62C94A" />
        <Path d="M72 14 C66 18 68 24 73 25 C71 31 77 30 80 34 C70 33 62 40 64 49 C68 57 75 54 77 61 C76 70 80 77 86 73 L98 50 L92 22 Z" fill="#62C94A" />
      </G>
    </Art>
  );
}

export function RobotPicture({ size }) {
  return (
    <Art size={size}>
      <Defs>
        <LinearGradient id="home-robot" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#D3D8E2" />
        </LinearGradient>
      </Defs>
      <Ground color="#2C7A3A" />
      <Path d="M50 24 V14" stroke="#2A3142" strokeWidth={4.5} />
      <Circle cx={50} cy={9} r={8} fill="#EE2B2B" />
      <Circle cx={47.5} cy={6.5} r={2.2} fill="#FFFFFF" opacity={0.6} />
      <Rect x={1} y={42} width={13} height={25} rx={6} fill="#69748A" />
      <Rect x={86} y={42} width={13} height={25} rx={6} fill="#69748A" />
      <Path d="M30 80 H70 C72 84 76 85 77 90 H23 C24 85 28 84 30 80 Z" fill="#D3D8E2" stroke="#AEB5C4" strokeWidth={1.5} strokeLinejoin="round" />
      <Rect x={7} y={23} width={86} height={60} rx={24} fill="url(#home-robot)" stroke="#B9C0CE" strokeWidth={1.8} />
      <Rect x={18} y={35} width={64} height={38} rx={15} fill="#101A2E" />
      <Circle cx={35} cy={51} r={5.5} fill="#22D3EE" />
      <Circle cx={65} cy={51} r={5.5} fill="#22D3EE" />
      <Path d="M42 61 Q50 68 58 61" stroke="#22D3EE" strokeWidth={3.4} strokeLinecap="round" fill="none" />
    </Art>
  );
}

// A phone shared by two players.
export function PhonePicture({ size }) {
  return (
    <Art size={size}>
      <Defs>
        <RadialGradient id="home-left" cx="0.4" cy="0.25" r="0.9">
          <Stop offset="0" stopColor="#8CCBFF" />
          <Stop offset="1" stopColor="#2C8BEA" />
        </RadialGradient>
        <RadialGradient id="home-right" cx="0.4" cy="0.25" r="0.9">
          <Stop offset="0" stopColor="#FF8272" />
          <Stop offset="1" stopColor="#E0301F" />
        </RadialGradient>
      </Defs>
      <Ground color="#8A4B16" rx={46} />
      <Circle cx={18} cy={47} r={13} fill="url(#home-left)" />
      <Path d="M0 84 C0 68 8 61 18 61 C28 61 36 68 36 84 Q18 90 0 84 Z" fill="url(#home-left)" />
      <Circle cx={82} cy={47} r={13} fill="url(#home-right)" />
      <Path d="M64 84 C64 68 72 61 82 61 C92 61 100 68 100 84 Q82 90 64 84 Z" fill="url(#home-right)" />
      <Rect x={26} y={8} width={48} height={84} rx={8} fill="#23262F" />
      <Rect x={30} y={19} width={40} height={61} rx={3} fill="#FFFFFF" />
      <Rect x={43} y={12} width={14} height={3} rx={1.5} fill="#0C0E13" />
      {[['#FB9230', 35, 34], ['#22B35E', 51.5, 34], ['#2C8BEA', 35, 51], ['#F4691E', 51.5, 51]].map(([fill, x, y]) => (
        <Rect key={fill} x={x} y={y} width={13.5} height={13.5} rx={2.5} fill={fill} />
      ))}
    </Art>
  );
}

export function BookPicture({ size }) {
  return (
    <Art size={size}>
      <Defs>
        <LinearGradient id="home-page" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFCF2" />
          <Stop offset="1" stopColor="#EADFC8" />
        </LinearGradient>
      </Defs>
      <Ground color="#3D2A7A" rx={46} />
      <Path d="M2 27 Q2 24 5 24 H95 Q98 24 98 27 V80 Q98 83 95 83 H60 Q55 90 50 90 Q45 90 40 83 H5 Q2 83 2 80 Z" fill="#2A3154" />
      <Path d="M8 20 Q34 13 50 24 V83 Q34 72 8 77 Z M92 20 Q66 13 50 24 V83 Q66 72 92 77 Z" fill="url(#home-page)" />
      <Path d="M50 24 V83" stroke="#CDBF9F" strokeWidth={1.4} />
      <Path d="M18 31 Q30 29 41 34 M18 41 Q30 39 41 44 M18 51 Q30 49 41 54 M18 61 Q30 59 41 64" stroke="#CFC3A8" strokeWidth={3.2} strokeLinecap="round" fill="none" />
      <Path d="M61 37 C61 26 80 26 80 38 C80 46 70.5 46 70.5 54" stroke="#5F3BD0" strokeWidth={6.5} strokeLinecap="round" fill="none" />
      <Circle cx={70.5} cy={65} r={4} fill="#5F3BD0" />
    </Art>
  );
}
