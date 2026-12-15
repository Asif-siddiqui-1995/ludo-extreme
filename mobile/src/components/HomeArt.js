import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import Pin, { pinGradients } from './Pin';

// Full-color pictures for the home screen cards, on a 100 x 80 grid.
function Art({ height, children }) {
  return <Svg width={height * 1.25} height={height} viewBox="0 0 100 80">{children}</Svg>;
}
const Ground = ({ rx = 34 }) => <Ellipse cx={50} cy={74} rx={rx} ry={5} fill="#000000" opacity={0.25} />;

export function GlobeArt({ height }) {
  return (
    <Art height={height}>
      <Defs>
        <RadialGradient id="globe-sea" cx="0.35" cy="0.3" r="0.8">
          <Stop offset="0" stopColor="#C9F3FF" />
          <Stop offset="0.45" stopColor="#3DB5F5" />
          <Stop offset="1" stopColor="#0A4C9C" />
        </RadialGradient>
        {pinGradients()}
      </Defs>
      <Ground />
      <Circle cx={50} cy={44} r={29} fill="url(#globe-sea)" stroke="#07306B" strokeWidth={2.5} />
      <Path
        d="M30 30 C36 20 48 19 53 23 C56 28 47 30 46 35 C44 41 36 38 33 43 C29 42 28 35 30 30 Z M58 36 C66 31 75 36 76 44 C74 54 67 61 61 60 C57 54 62 50 57 46 C53 43 54 38 58 36 Z M37 52 C43 50 48 55 46 61 C44 67 40 67 38 63 C36 59 34 55 37 52 Z"
        fill="#49C45A"
        stroke="#1C7A34"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <Path d="M27 44 A23 23 0 0 1 43 22" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Pin x={26} y={56} r={9} color="red" />
      <Pin x={75} y={40} r={9} color="yellow" />
      <Pin x={66} y={72} r={9} color="green" />
    </Art>
  );
}

export function RobotArt({ height }) {
  return (
    <Art height={height}>
      <Defs>
        <LinearGradient id="robot-metal" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#A9BACB" />
        </LinearGradient>
        <LinearGradient id="robot-screen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#23406E" />
          <Stop offset="1" stopColor="#0B1B38" />
        </LinearGradient>
      </Defs>
      <Ground />
      <Path d="M50 17 V9" stroke="#51647A" strokeWidth={4} strokeLinecap="round" />
      <Circle cx={50} cy={8} r={5} fill="#FF4B52" stroke="#7E0B12" strokeWidth={2} />
      <Path d="M34 74 C34 62 40 59 50 59 C60 59 66 62 66 74 Z" fill="url(#robot-metal)" stroke="#3A4A5E" strokeWidth={2.5} strokeLinejoin="round" />
      <Circle cx={50} cy={68} r={3.4} fill="#FFC928" stroke="#8A5600" strokeWidth={1.5} />
      <Rect x={16} y={30} width={10} height={18} rx={4} fill="#FFC928" stroke="#8A5600" strokeWidth={2} />
      <Rect x={74} y={30} width={10} height={18} rx={4} fill="#FFC928" stroke="#8A5600" strokeWidth={2} />
      <Rect x={22} y={17} width={56} height={44} rx={14} fill="url(#robot-metal)" stroke="#3A4A5E" strokeWidth={2.5} />
      <Rect x={29} y={25} width={42} height={28} rx={9} fill="url(#robot-screen)" />
      <Circle cx={41} cy={36} r={4.6} fill="#57F0FF" />
      <Circle cx={59} cy={36} r={4.6} fill="#57F0FF" />
      <Path d="M42 45 Q50 51 58 45" stroke="#57F0FF" strokeWidth={2.8} strokeLinecap="round" fill="none" />
    </Art>
  );
}

// A phone being shared by two players.
export function PassArt({ height }) {
  return (
    <Art height={height}>
      <Defs>{pinGradients()}</Defs>
      <Ground rx={40} />
      <G transform="rotate(-8 50 42)">
        <Rect x={32} y={9} width={36} height={62} rx={6} fill="#1B2436" stroke="#070C18" strokeWidth={2} />
        <Rect x={35.5} y={15} width={29} height={50} rx={2} fill="#FFFFFF" />
        {[['#F3232C', 37, 27], ['#00A650', 51.5, 27], ['#1683B2', 37, 41.5], ['#FFDC00', 51.5, 41.5]].map(([fill, x, y]) => (
          <Rect key={fill} x={x} y={y} width={11.5} height={11.5} rx={1.5} fill={fill} />
        ))}
      </G>
      <Pin x={20} y={72} r={14} color="blue" />
      <Pin x={80} y={72} r={14} color="red" />
    </Art>
  );
}

export function BookArt({ height }) {
  return (
    <Art height={height}>
      <Defs>
        <LinearGradient id="book-page" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFDF2" />
          <Stop offset="1" stopColor="#E9DDBB" />
        </LinearGradient>
      </Defs>
      <Ground rx={40} />
      <Path d="M8 22 Q30 12 50 22 Q70 12 92 22 V72 Q70 64 50 73 Q30 64 8 72 Z" fill="#B3121B" stroke="#4A070B" strokeWidth={2.5} strokeLinejoin="round" />
      <Path
        d="M13 19 Q32 10 50 20 V68 Q32 59 13 67 Z M87 19 Q68 10 50 20 V68 Q68 59 87 67 Z"
        fill="url(#book-page)"
        stroke="#8A7A50"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <Path d="M20 29 Q32 24 43 29 M20 38 Q32 33 43 38 M20 47 Q32 42 43 47 M20 56 Q32 51 43 56" stroke="#B9AA80" strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Path d="M60.5 33 C60.5 23 77 23 77 33 C77 40 68.5 40 68.5 46" stroke="#7C3AED" strokeWidth={5.5} strokeLinecap="round" fill="none" />
      <Circle cx={68.5} cy={55.5} r={3.4} fill="#7C3AED" />
    </Art>
  );
}

// A board with a plus badge: host a new room.
export function CreateArt({ height }) {
  return (
    <Art height={height}>
      <Defs>{pinGradients()}</Defs>
      <Ground />
      <G transform="rotate(-6 48 42)">
        <Rect x={18} y={12} width={58} height={58} rx={7} fill="#FFC928" stroke="#8A5600" strokeWidth={2.5} />
        <Rect x={23} y={17} width={48} height={48} rx={2} fill="#FFFFFF" />
        {[['#F3232C', 23, 17], ['#00A650', 52, 17], ['#1683B2', 23, 46], ['#FFDC00', 52, 46]].map(([fill, x, y]) => (
          <G key={fill}>
            <Rect x={x} y={y} width={19} height={19} rx={2} fill={fill} />
            <Circle cx={x + 9.5} cy={y + 9.5} r={5.5} fill="#FFFFFF" />
          </G>
        ))}
      </G>
      <Pin x={47} y={46} r={10} color="red" />
      <Circle cx={78} cy={58} r={15} fill="#22B14C" stroke="#FFFFFF" strokeWidth={3} />
      <Path d="M78 50 V66 M70 58 H86" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" />
    </Art>
  );
}

// A gold key on a room ticket: join with a code.
export function JoinArt({ height }) {
  return (
    <Art height={height}>
      <Defs>
        <LinearGradient id="key-gold" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFF3A6" />
          <Stop offset="0.5" stopColor="#FFC928" />
          <Stop offset="1" stopColor="#D98A00" />
        </LinearGradient>
      </Defs>
      <Ground rx={40} />
      <G transform="rotate(-7 50 44)">
        <Path d="M10 22 H90 V36 A7 7 0 0 0 90 50 V66 H10 V50 A7 7 0 0 0 10 36 Z" fill="#FFF8E3" stroke="#8A5600" strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M22 31 H62 M22 57 H50" stroke="#D9C79A" strokeWidth={4} strokeLinecap="round" />
        {['#F3232C', '#00A650', '#FFC400', '#1683B2'].map((fill, i) => <Rect key={fill} x={20 + i * 12} y={38} width={9.5} height={12} rx={2} fill={fill} />)}
      </G>
      <G transform="rotate(38 74 46)">
        <Path d="M71 44 H77 V76 H71 Z M77 62 H85 V67 H77 Z M77 70 H83 V75 H77 Z" fill="url(#key-gold)" stroke="#8A5600" strokeWidth={2} strokeLinejoin="round" />
        <Circle cx={74} cy={34} r={13} fill="url(#key-gold)" stroke="#8A5600" strokeWidth={2.5} />
        <Circle cx={74} cy={32} r={5} fill="#FFF8E3" stroke="#8A5600" strokeWidth={2} />
      </G>
    </Art>
  );
}
