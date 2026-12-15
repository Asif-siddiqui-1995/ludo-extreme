import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';
import { COLORS, HOME_PROGRESS, LAST_TRACK_PROGRESS, SAFE_SQUARES, absolutePosition } from '../game/engine';
import { BASE_INSET, BASE_ORIGINS, BASE_SPOTS, BASE_SPOT_RADIUS, HOME_COLUMNS, START_CELLS, TRACK, tokenPoint } from '../game/boardLayout';
import { planAnimation, progressMap } from '../game/animationPlan';
import { HomeBurst } from './Celebration';
import { layoutTokens, moveKeyframes, rotatePoint, shuffleKeyframes } from '../game/tokenMotion';
import BoardToken from './BoardToken';

export const BOARD_COLORS = { red: '#F3232C', green: '#00A650', yellow: '#FFDC00', blue: '#1683B2' };
const TOKEN_RADIUS = 0.4; // of a square

// Corners in clockwise order. The engine places red top-left; the board is
// turned so the viewer's color sits bottom-left.
export const CORNERS = ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'];
export const quarterTurnsFor = (color) => (color ? (COLORS.indexOf(color) + 1) % 4 : 0);
export const cornerOf = (color, turns) => CORNERS[(COLORS.indexOf(color) - turns + 8) % 4];

function starPoints(cx, cy, outer = 0.34, inner = 0.15) {
  const points = [];
  for (let index = 0; index < 10; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * index - Math.PI / 2;
    points.push(`${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`);
  }
  return points.join(' ');
}

// Arrow on the last track square, pointing into the color's home lane.
function EntryArrow({ color }) {
  const [c, r] = TRACK[absolutePosition(color, LAST_TRACK_PROGRESS)];
  const [hc, hr] = HOME_COLUMNS[color][0];
  const angle = Math.atan2(hr - r, hc - c) * (180 / Math.PI);
  return (
    <G transform={`rotate(${angle} ${c + 0.5} ${r + 0.5})`}>
      <Path
        d={`M ${c + 0.2} ${r + 0.5} L ${c + 0.78} ${r + 0.5} M ${c + 0.56} ${r + 0.3} L ${c + 0.8} ${r + 0.5} L ${c + 0.56} ${r + 0.7}`}
        stroke={BOARD_COLORS[color]}
        strokeWidth={0.07}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </G>
  );
}

const StaticBoard = memo(function StaticBoard({ size, turns }) {
  const cells = [];
  TRACK.forEach(([c, r], index) => {
    const startColor = Object.keys(START_CELLS).find((color) => START_CELLS[color][0] === c && START_CELLS[color][1] === r);
    cells.push(
      <Rect key={`t${index}`} x={c} y={r} width={1} height={1} fill={startColor ? BOARD_COLORS[startColor] : '#FFFFFF'} stroke="#8E949B" strokeWidth={0.025} />,
    );
    if (SAFE_SQUARES.includes(index) && !startColor) {
      cells.push(<Polygon key={`s${index}`} points={starPoints(c + 0.5, r + 0.51, 0.3, 0.13)} fill="#FFFFFF" stroke="#8996AD" strokeWidth={0.04} />);
    }
  });
  Object.entries(HOME_COLUMNS).forEach(([color, column]) => {
    column.forEach(([c, r], index) => {
      cells.push(<Rect key={`h${color}${index}`} x={c} y={r} width={1} height={1} fill={BOARD_COLORS[color]} stroke="#8E949B" strokeWidth={0.025} />);
    });
  });

  return (
    <Svg width={size} height={size} viewBox="0 0 15 15">
      <G transform={`rotate(${-90 * turns} 7.5 7.5)`}>
        <Rect x={0} y={0} width={15} height={15} fill="#FFFFFF" stroke="#AAB1B9" strokeWidth={0.06} />
        {Object.entries(BASE_ORIGINS).map(([color, [x, y]]) => (
          <G key={color}>
            <Rect x={x} y={y} width={6} height={6} fill={BOARD_COLORS[color]} />
            <Rect x={x + BASE_INSET} y={y + BASE_INSET} width={6 - 2 * BASE_INSET} height={6 - 2 * BASE_INSET} rx={0.12} fill="#FFFFFF" stroke="#D5D9DE" strokeWidth={0.07} />
            {BASE_SPOTS.map(([sx, sy]) => (
              <Circle key={`${sx}${sy}`} cx={x + sx} cy={y + sy} r={BASE_SPOT_RADIUS} fill={BOARD_COLORS[color]} stroke="#2B2F36" strokeWidth={0.03} />
            ))}
          </G>
        ))}
        {cells}
        {COLORS.map((color) => <EntryArrow key={color} color={color} />)}
        <Polygon points="6,6 9,6 7.5,7.5" fill={BOARD_COLORS.green} />
        <Polygon points="9,6 9,9 7.5,7.5" fill={BOARD_COLORS.yellow} />
        <Polygon points="9,9 6,9 7.5,7.5" fill={BOARD_COLORS.blue} />
        <Polygon points="6,9 6,6 7.5,7.5" fill={BOARD_COLORS.red} />
      </G>
    </Svg>
  );
});

// Plays state changes as animations, one after another, so a quick follow-up
// action (like a bot rolling) never cuts an animation short. Returns the plan
// being played, or null, and the progress map to show when nothing moves.
function useBoardAnimation(game, onSound) {
  const onSoundRef = useRef(onSound);
  onSoundRef.current = onSound;
  const [tracked, setTracked] = useState(() => ({ game, committed: progressMap(game), queue: [], count: 0 }));
  const [homeBurst, setHomeBurst] = useState(null); // { id, color } of the last token to get home
  let { queue, committed } = tracked;

  // Planned during render so the very first frame already shows the start position.
  if (tracked.game !== game) {
    const next = progressMap(game);
    const plan = planAnimation(committed, next);
    const count = tracked.count + 1;
    if (plan) queue = [...queue, { ...plan, id: count }];
    committed = next;
    setTracked({ game, committed, queue, count });
  }

  const active = queue[0] || null;
  useEffect(() => {
    if (!active) return undefined;
    const timers = active.sounds.map((sound) => setTimeout(() => {
      onSoundRef.current?.(sound.name);
      if (sound.name === 'home') setHomeBurst((last) => ({ id: (last?.id || 0) + 1, color: sound.color }));
    }, sound.at));
    timers.push(setTimeout(() => {
      setTracked((current) => ({ ...current, queue: current.queue.filter((plan) => plan !== active) }));
    }, active.duration + SETTLE_MS));
    return () => timers.forEach(clearTimeout);
  }, [active]);

  return { active, committed, homeBurst };
}

const SETTLE_MS = 30; // lets the native animation draw its last frame

// White with a dark outline stands out on every board and token color.
const MARKER_FILL = '#FFFFFF';
const MARKER_OUTLINE = '#1B1F2A';

// Animated "you can move this" ripple, drawn as native views over the board
// (so they animate smoothly) with pointerEvents off (so taps reach the token).
function MoveMarkers({ tokens, unit }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const active = tokens.length > 0;

  useEffect(() => {
    if (!active) return undefined;
    pulse.setValue(0);
    const loop = Animated.loop(Animated.timing(pulse, {
      toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true,
    }));
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);

  if (!active) return null;
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.45] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.45, 0] });

  return tokens.map((token) => {
    const ring = unit * TOKEN_RADIUS * token.scale * 2.64;
    return (
      <Animated.View
        key={`${token.color}-${token.tokenIndex}`}
        pointerEvents="none"
          style={{
            position: 'absolute',
            zIndex: 2000,
            left: token.x * unit - ring / 2,
            top: token.y * unit - ring / 2,
            width: ring,
            height: ring,
            borderRadius: ring / 2,
            borderWidth: Math.max(1.5, unit * 0.03),
            borderColor: MARKER_OUTLINE,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          }}
        >
          <View style={{ flex: 1, borderRadius: ring / 2, borderWidth: Math.max(2, unit * 0.07), borderColor: MARKER_FILL }} />
      </Animated.View>
    );
  });
}

const NONE = [];

function LudoBoard({ game, size, movableTokens = NONE, onTokenPress, perspective, onSound }) {
  const turns = quarterTurnsFor(perspective);
  const { active, committed, homeBurst } = useBoardAnimation(game, onSound);
  const unit = size / 15;
  const onPressRef = useRef(onTokenPress);
  onPressRef.current = onTokenPress;
  const press = useCallback((tokenIndex) => onPressRef.current?.(tokenIndex), []);

  // Where every token rests, and for the ones that move, how they get there.
  const { layout, moves } = useMemo(() => {
    if (!active) return { layout: layoutTokens(committed, turns), moves: {} };
    const from = layoutTokens(active.prev, turns);
    const to = layoutTokens(active.next, turns);
    const moving = {};
    Object.keys(to).forEach((key) => {
      const travels = Boolean(active.tracks[key]);
      const shifts = from[key].x !== to[key].x || from[key].y !== to[key].y || from[key].scale !== to[key].scale;
      if (!travels && !shifts) return;
      moving[key] = {
        id: active.id,
        travels,
        duration: active.duration,
        frames: travels ? moveKeyframes(key, active, from[key], to[key], turns) : shuffleKeyframes(active, from[key], to[key]),
      };
    });
    return { layout: to, moves: moving };
  }, [active, committed, turns]);

  const current = game.players[game.currentPlayerIndex]?.color;
  const tokens = game.players.flatMap((player) => player.tokens.map((_, tokenIndex) => {
    const key = `${player.color}-${tokenIndex}`;
    const movable = !active && player.color === current && movableTokens.includes(tokenIndex);
    return { key, color: player.color, tokenIndex, movable, ...layout[key] };
  }));
  const markers = tokens.filter((token) => token.movable);
  const burstSpot = homeBurst && tokenPoint(homeBurst.color, HOME_PROGRESS, 0);
  const burstAt = burstSpot && rotatePoint(burstSpot.x, burstSpot.y, turns);

  return (
    <View style={{ width: size, height: size }}>
      <StaticBoard size={size} turns={turns} />
      {tokens.map(({ key, color, tokenIndex, x, y, scale, inBase, movable }) => (
        <BoardToken
          key={key}
          color={color}
          tokenIndex={tokenIndex}
          label={`Move ${color} token ${tokenIndex + 1}`}
          baseColor={BOARD_COLORS[color]}
          x={x}
          y={y}
          scale={scale}
          inBase={inBase}
          move={moves[key]}
          flying={Boolean(moves[key]?.travels)}
          unit={unit}
          movable={movable}
          onPress={press}
        />
      ))}
      <MoveMarkers tokens={markers} unit={unit} />
      {burstAt ? (
        <HomeBurst key={homeBurst.id} x={burstAt[0] * unit} y={burstAt[1] * unit} unit={unit} color={BOARD_COLORS[homeBurst.color]} />
      ) : null}
    </View>
  );
}

export default memo(LudoBoard);
