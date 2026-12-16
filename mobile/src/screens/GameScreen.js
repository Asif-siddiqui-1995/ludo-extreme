import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import Backdrop from '../components/Backdrop';
import IconButton from '../components/IconButton';
import LudoBoard, { BOARD_COLORS, cornerOf, quarterTurnsFor } from '../components/LudoBoard';
import PlayerPanel from '../components/PlayerPanel';
import Confetti from '../components/Confetti';
import WinnerCelebration, { CELEBRATION_MS } from '../components/Celebration';
import GameSettingsModal from '../components/GameSettingsModal';
import { GearIcon, PauseIcon } from '../components/HomeIcons';
import { useLocalGame, useOnlineGame } from '../game/useGame';
import { useFeedback, useSound } from '../settings/SettingsContext';
import { preloadSounds } from '../sound/sounds';
import { colors } from '../theme/colors';
import { PANEL_HEIGHT, screenScale } from '../theme/scale';

const PRELOAD_DELAY_MS = 350;
const LAST_HOP_MS = 1000; // lets the winning token finish its move first

function useGameFeedback() {
  const feedback = useFeedback();
  const sound = useSound();
  return useCallback((events) => {
    const types = new Set(events.map((event) => event.type));
    if (types.has('dice_rolled')) sound('dice');
    if (types.has('token_captured') || types.has('token_home') || types.has('player_won')) feedback('good');
    else if (types.has('three_sixes')) feedback('bad');
    else if (types.has('dice_rolled')) feedback('light');
  }, [feedback, sound]);
}

function GameView({ navigation, route, controller, onPause, onResume, perspective, myIds, settingsOpen, setSettingsOpen }) {
  const { game, lastRoll, canAct, paused, roll, move, error, info } = controller;
  const sound = useSound();
  // After the screen has opened, so loading doesn't disturb the transition.
  useEffect(() => {
    const timer = setTimeout(preloadSounds, PRELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  // Handlers that never change, so the board and panels can skip renders.
  const actions = useRef({ roll, move });
  actions.current = { roll, move };
  const onRoll = useCallback(() => actions.current.roll(), []);
  const onMove = useCallback((tokenIndex) => actions.current.move(tokenIndex), []);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = screenScale(width, height);
  // Measure the real space left for the play area, then fit the board and the
  // two panel rows into it, so the layout is identical on every screen size.
  const [area, setArea] = useState(null);
  const panelHeight = Math.round(PANEL_HEIGHT * scale);
  const gap = Math.round(8 * scale);
  const frame = Math.max(3, Math.round(4 * scale));
  const boardSize = area
    ? Math.floor(Math.min(area.width - 2 * frame, area.height - 2 * (panelHeight + gap) - 2 * frame))
    : 0;
  const rowWidth = boardSize + 2 * frame;
  const panelWidth = Math.floor((rowWidth - gap) / 2);
  const allowLeave = useRef(false);
  const current = game.players[game.currentPlayerIndex];
  const winner = game.players.find((player) => player.id === game.winnerId);
  const turns = quarterTurnsFor(perspective);

  // Android back button pauses instead of silently abandoning the match.
  useEffect(() => navigation.addListener('beforeRemove', (event) => {
    if (allowLeave.current || game.phase === 'finished' || event.data.action.type === 'POP_TO_TOP') return;
    event.preventDefault();
    onPause();
  }), [navigation, game.phase, onPause]);

  // Win: last hop, then the celebration, then the result screen.
  const [celebrating, setCelebrating] = useState(false);
  const winnerName = winner?.name;
  const winnerColor = winner?.color;
  useEffect(() => {
    if (!winnerColor) return undefined;
    const party = setTimeout(() => setCelebrating(true), LAST_HOP_MS);
    const finish = setTimeout(() => {
      allowLeave.current = true;
      navigation.replace('Result', {
        winnerName,
        winnerColor,
        replay: route.params?.mode === 'online' ? null : route.params,
      });
    }, LAST_HOP_MS + CELEBRATION_MS);
    return () => {
      clearTimeout(party);
      clearTimeout(finish);
    };
  }, [navigation, route.params, winnerName, winnerColor]);

  useEffect(() => {
    if (celebrating) sound('win');
  }, [celebrating, sound]);

  const movable = useMemo(
    () => (game.phase === 'moving' && canAct ? game.validMoves.map((m) => m.tokenIndex) : []),
    [game, canAct],
  );
  const byCorner = Object.fromEntries(game.players.map((player) => [cornerOf(player.color, turns), player]));
  const canRoll = canAct && game.phase === 'rolling' && !paused;

  const panel = (corner) => {
    const player = byCorner[corner];
    const rolledLast = Boolean(player) && lastRoll?.playerId === player.id;
    const isCurrent = player?.id === current.id && !winner;
    return (
      <PlayerPanel
        name={player?.name}
        playerColor={player?.color}
        isBot={Boolean(player?.isBot)}
        corner={corner}
        isCurrent={isCurrent}
        isYou={Boolean(player && myIds.includes(player.id) && myIds.length === 1)}
        maxWidth={panelWidth}
        scale={scale}
        rolled={rolledLast ? lastRoll.value : null}
        rollKey={rolledLast ? lastRoll.key : 0}
        canRoll={isCurrent && canRoll}
        onRoll={onRoll}
      />
    );
  };

  // Only problems, players coming and going, and an online pause are worth a message.
  const notice = error || info || (paused ? 'Game paused' : null);

  return (
    <View style={styles.root}>
      <Backdrop width={width} height={height} s={scale} bottomInset={insets.bottom} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <IconButton label="Pause" disabled={Boolean(winner)} onPress={onPause} size={42} icon={<PauseIcon size={20} />} />
          <View style={[styles.turnPlate, { borderColor: BOARD_COLORS[(winner || current).color] }]}>
            <Text style={styles.turnText} numberOfLines={1}>
              {winner ? `${winner.name} wins!` : `${current.name}'s turn`}
            </Text>
          </View>
          <IconButton label="Settings" onPress={() => setSettingsOpen(true)} size={42} icon={<GearIcon size={24} />} />
        </View>

        <View
          style={styles.playArea}
          onLayout={(event) => {
            const { width: w, height: h } = event.nativeEvent.layout;
            if (!area || area.width !== w || area.height !== h) setArea({ width: w, height: h });
          }}
        >
          {boardSize > 0 ? (
            <View style={{ width: rowWidth, gap }}>
              <View style={styles.panelRow}>
                {panel('topLeft')}
                {panel('topRight')}
              </View>
              <View style={[styles.boardShadow, { width: rowWidth, height: rowWidth, padding: frame, borderRadius: frame * 1.5 }]}>
                <LudoBoard game={game} size={boardSize} movableTokens={movable} onTokenPress={onMove} perspective={perspective} onSound={sound} />
                {celebrating && winner ? (
                  <WinnerCelebration
                    size={boardSize}
                    inset={frame}
                    corner={cornerOf(winner.color, turns)}
                    color={winner.color}
                    title={myIds.length === 1 && myIds.includes(winner.id) ? 'YOU WIN!' : `${winner.name.toUpperCase()} WINS!`}
                  />
                ) : null}
              </View>
              <View style={styles.panelRow}>
                {panel('bottomLeft')}
                {panel('bottomRight')}
              </View>
            </View>
          ) : null}
        </View>

        {notice ? (
          <View pointerEvents="none" style={styles.toast}>
            <Text style={[styles.toastText, error && styles.toastError]} numberOfLines={2}>{notice}</Text>
          </View>
        ) : null}

        {onResume && paused ? (
          <Pressable style={styles.resume} onPress={onResume}>
            <Text style={styles.resumeText}>Resume</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>
      {celebrating ? <Confetti width={width} height={height} count={36} maxDelay={900} /> : null}
      <GameSettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        difficulty={game.difficulty}
        scale={scale}
      />
    </View>
  );
}

function LocalGame({ navigation, route }) {
  const focused = useIsFocused();
  const onEvents = useGameFeedback();
  const [players] = useState(route.params.players);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // The quick settings panel holds the bots, like the pause screen does.
  const controller = useLocalGame(players, { active: focused && !settingsOpen, onEvents, difficulty: route.params.difficulty });
  const onPause = useCallback(() => navigation.navigate('Pause', { online: false }), [navigation]);
  const humans = players.filter((player) => !player.isBot);
  return (
    <GameView
      navigation={navigation}
      route={route}
      controller={controller}
      onPause={onPause}
      perspective={humans[0]?.color}
      myIds={humans.map((player) => player.id)}
      settingsOpen={settingsOpen}
      setSettingsOpen={setSettingsOpen}
    />
  );
}

function OnlineGame({ navigation, route }) {
  const onEvents = useGameFeedback();
  const { session, game, room } = route.params;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const controller = useOnlineGame({ playerId: session.playerId, initialGame: game, initialRoom: room }, { onEvents });
  const onPause = useCallback(() => {
    controller.pause();
    navigation.navigate('Pause', { online: true });
  }, [controller, navigation]);
  const me = controller.game.players.find((player) => player.id === session.playerId);
  return (
    <GameView
      navigation={navigation}
      route={route}
      controller={controller}
      onPause={onPause}
      onResume={controller.resume}
      perspective={me?.color}
      myIds={[session.playerId]}
      settingsOpen={settingsOpen}
      setSettingsOpen={setSettingsOpen}
    />
  );
}

export default function GameScreen(props) {
  return props.route.params?.mode === 'online' ? <OnlineGame {...props} /> : <LocalGame {...props} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, paddingHorizontal: 8 },
  topBar: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  turnPlate: { flexShrink: 1, minWidth: 170, marginHorizontal: 10, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, borderWidth: 3, backgroundColor: colors.surface },
  turnText: { color: colors.text, fontWeight: '800', fontSize: 16, textAlign: 'center' },
  playArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  panelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  boardShadow: { backgroundColor: '#FFC94D', elevation: 6, shadowColor: colors.text, shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  toast: { alignItems: 'center', paddingVertical: 8 },
  toastText: { color: colors.text, fontWeight: '800', fontSize: 15, textAlign: 'center' },
  toastError: { color: colors.danger },
  resume: { alignSelf: 'center', backgroundColor: '#128A3D', paddingHorizontal: 28, paddingVertical: 12, borderRadius: 24, marginBottom: 8 },
  resumeText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
});
