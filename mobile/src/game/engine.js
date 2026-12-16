// LUDO EXTREME rules engine.
// Pure and deterministic given an rng: shared by the app (local / bot games)
// and the server (authoritative online games). Every action returns a new
// state plus the events it produced; the input state is never mutated.

export const COLORS = ['red', 'green', 'yellow', 'blue']; // clockwise turn order
export const START_INDEX = { red: 0, green: 13, yellow: 26, blue: 39 };
export const TRACK_LENGTH = 52;
export const LAST_TRACK_PROGRESS = 50; // last main-track square before the home column
export const HOME_PROGRESS = 56; // 51..55 is the home column, 56 is home
export const BASE = -1;
export const TOKENS_PER_PLAYER = 4;
export const SAFE_SQUARES = [0, 8, 13, 21, 26, 34, 39, 47];
// Kill rule: when a token stops within KILL_REACH squares in front of an
// opponent, that opponent's dice lines up the exact roll(s) to land on it
// with the game's kill chance, set by its difficulty (Extreme: 85%). 17 = 6 + 6 + 5, the furthest one turn can travel
// before a third six forfeits the turn.
export const DIFFICULTY_KILL_CHANCE = { Easy: 0, Normal: 0.25, Hard: 0.5, Extreme: 0.85 };
export const DIFFICULTIES = Object.keys(DIFFICULTY_KILL_CHANCE);
export const DEFAULT_DIFFICULTY = 'Extreme';
export const KILL_CHANCE = DIFFICULTY_KILL_CHANCE.Extreme;
export const cleanDifficulty = (value) => (DIFFICULTIES.includes(value) ? value : DEFAULT_DIFFICULTY);
export const KILL_REACH = 17;
// Tokens on the last stretch before their home lane (the final 13 squares of
// the lap) are never targeted by lined-up kills. They can still be captured
// by an ordinary roll.
export const PROTECTED_FROM = 38;

export const isProtectedNearHome = (progress) => progress >= PROTECTED_FROM && progress <= LAST_TRACK_PROGRESS;

const clone = (value) => JSON.parse(JSON.stringify(value));

export function absolutePosition(color, progress) {
  if (progress < 0 || progress > LAST_TRACK_PROGRESS) return null;
  return (START_INDEX[color] + progress) % TRACK_LENGTH;
}

export function isSafeSquare(absolute) {
  return SAFE_SQUARES.includes(absolute);
}

export function createGame(playerConfigs, { difficulty } = {}) {
  const level = cleanDifficulty(difficulty);
  if (!Array.isArray(playerConfigs) || playerConfigs.length < 2 || playerConfigs.length > 4) {
    throw new Error('A game needs 2 to 4 players');
  }
  const seen = new Set();
  for (const player of playerConfigs) {
    if (!COLORS.includes(player.color)) throw new Error(`Unknown color ${player.color}`);
    if (seen.has(player.color)) throw new Error(`Duplicate color ${player.color}`);
    seen.add(player.color);
  }
  const players = [...playerConfigs]
    .sort((a, b) => COLORS.indexOf(a.color) - COLORS.indexOf(b.color))
    .map((player) => ({
      id: String(player.id ?? player.color),
      name: String(player.name ?? player.color),
      color: player.color,
      isBot: Boolean(player.isBot),
      difficulty: player.difficulty ?? null,
      tokens: Array.from({ length: TOKENS_PER_PLAYER }, () => ({ progress: BASE })),
    }));
  return {
    players,
    currentPlayerIndex: 0,
    phase: 'rolling', // rolling | moving | finished
    dice: null,
    consecutiveSixes: 0,
    validMoves: [],
    winnerId: null,
    turn: 1,
    difficulty: level,
    killChance: DIFFICULTY_KILL_CHANCE[level],
    killRoll: null, // this turn's kill-chance decision: true = dice lined up for a kill
    killTarget: null, // token the lined-up roll is meant for
  };
}

export function currentPlayer(state) {
  return state.players[state.currentPlayerIndex];
}

// Two tokens of one player never share a square (base and home are exempt).
const isOwnSquare = (player, progress) => (
  progress !== HOME_PROGRESS && player.tokens.some((token) => token.progress === progress)
);

// Where this roll takes a token, or null if it cannot use the roll at all.
function destination(token, dice) {
  if (token.progress === HOME_PROGRESS) return null;
  if (token.progress === BASE) return dice === 6 ? 0 : null;
  const to = token.progress + dice;
  return to <= HOME_PROGRESS ? to : null;
}

// The numbers the dice may show: none that could put a token on a square held
// by another token of the same player, and no third six in a row. In the rare
// positions where that rules out everything (such as tokens 0, 1, 4 and 6
// squares along) any number may come up, and getValidMoves blocks the sharing.
export function allowedFaces(state) {
  const player = currentPlayer(state);
  const faces = state.consecutiveSixes >= 2 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6];
  const apart = faces.filter((dice) => !player.tokens.some((token) => {
    const to = destination(token, dice);
    return to !== null && isOwnSquare(player, to);
  }));
  return apart.length ? apart : faces;
}

export function getValidMoves(state, dice = state.dice) {
  const player = currentPlayer(state);
  if (!player || !dice) return [];
  const moves = [];
  player.tokens.forEach((token, tokenIndex) => {
    const to = destination(token, dice);
    if (to !== null && !isOwnSquare(player, to)) moves.push({ tokenIndex, from: token.progress, to });
  });
  return moves;
}

// Opponent tokens close enough behind this square to get a lined-up kill roll.
// Used by the bots to judge danger.
export function threatsTo(state, color, progress) {
  const absolute = absolutePosition(color, progress);
  if (absolute === null || isSafeSquare(absolute)) return [];
  const threats = [];
  for (const player of state.players) {
    if (player.color === color) continue;
    player.tokens.forEach((token, tokenIndex) => {
      const from = absolutePosition(player.color, token.progress);
      if (from === null) return;
      const distance = (absolute - from + TRACK_LENGTH) % TRACK_LENGTH;
      if (distance >= 1 && distance <= KILL_REACH && token.progress + distance <= LAST_TRACK_PROGRESS) {
        threats.push({ color: player.color, tokenIndex, distance });
      }
    });
  }
  return threats;
}

// The kill the dice should line up for the current player, if any: the
// opponent token (not on a safe square) that one of their tokens can reach
// exactly in the fewest rolls this turn. Tokens in base need a 6 to come out
// first. Returns { tokenIndex, distance, rolls, roll } where roll is the
// value this roll should show. Rolls that would make two of the player's own
// tokens share a square are never used.
export function findKillChain(state) {
  const player = currentPlayer(state);
  const sixesLeft = 2 - state.consecutiveSixes; // a third six would forfeit the turn
  const faces = allowedFaces(state);
  let best = null;
  for (const opponent of state.players) {
    if (opponent.color === player.color) continue;
    for (const victim of opponent.tokens) {
      const target = absolutePosition(opponent.color, victim.progress);
      if (target === null || isSafeSquare(target) || isProtectedNearHome(victim.progress)) continue;
      player.tokens.forEach((token, tokenIndex) => {
        const inBase = token.progress === BASE;
        const from = inBase ? START_INDEX[player.color] : absolutePosition(player.color, token.progress);
        if (from === null) return;
        const distance = (target - from + TRACK_LENGTH) % TRACK_LENGTH;
        if (distance < 1 || distance > KILL_REACH) return;
        if (!inBase && token.progress + distance > LAST_TRACK_PROGRESS) return; // would turn into its home lane
        const sixes = Math.floor(distance / 6) + (inBase ? 1 : 0);
        if (sixes > sixesLeft) return;
        const rolls = sixes + (distance % 6 === 0 ? 0 : 1);
        const roll = inBase || distance >= 6 ? 6 : distance;
        if (!faces.includes(roll) || isOwnSquare(player, destination(token, roll))) return;
        if (!best || rolls < best.rolls || (rolls === best.rolls && distance < best.distance)) {
          best = { tokenIndex, distance, rolls, roll };
        }
      });
    }
  }
  return best;
}

function nextDiceValue(state, rng) {
  const faces = allowedFaces(state);
  const killChance = state.killChance ?? KILL_CHANCE;
  // Easy: fair dice, the kill rule is off.
  const chain = killChance > 0 ? findKillChain(state) : null;
  state.killTarget = null;
  if (!chain) return faces[Math.floor(rng() * faces.length)];
  if (state.killRoll === null || state.killRoll === undefined) state.killRoll = rng() < killChance;
  if (state.killRoll) {
    state.killTarget = chain.tokenIndex;
    return chain.roll;
  }
  // The other 15%: an ordinary roll that avoids the kill number.
  const avoiding = faces.filter((value) => value !== chain.roll);
  const others = avoiding.length ? avoiding : faces;
  return others[Math.floor(rng() * others.length)];
}

function fail(state, error) {
  return { ok: false, error, state, events: [] };
}

export function rollDice(state, rng = Math.random, forcedValue) {
  if (state.phase !== 'rolling') return fail(state, 'You cannot roll right now');
  const next = clone(state);
  const events = [];
  const player = currentPlayer(next);
  const value = forcedValue ?? nextDiceValue(next, rng);
  next.dice = value;
  next.consecutiveSixes = value === 6 ? next.consecutiveSixes + 1 : 0;
  events.push({ type: 'dice_rolled', playerId: player.id, color: player.color, value });

  if (next.consecutiveSixes === 3) { // only reachable with a forced value; the dice never roll a third six
    events.push({ type: 'three_sixes', playerId: player.id, color: player.color });
    advanceTurn(next, events);
    return { ok: true, state: next, events };
  }

  const moves = getValidMoves(next, value);
  if (moves.length === 0) {
    events.push({ type: 'no_moves', playerId: player.id, color: player.color });
    if (value === 6) {
      next.dice = null;
      next.validMoves = [];
    } else {
      advanceTurn(next, events);
    }
    return { ok: true, state: next, events };
  }

  next.phase = 'moving';
  next.validMoves = moves;
  events.push({ type: 'valid_moves', playerId: player.id, color: player.color, moves });
  return { ok: true, state: next, events };
}

export function moveToken(state, tokenIndex) {
  if (state.phase !== 'moving') return fail(state, 'Roll the dice first');
  const move = state.validMoves.find((candidate) => candidate.tokenIndex === tokenIndex);
  if (!move) return fail(state, 'That token cannot move');

  const next = clone(state);
  const events = [];
  const player = currentPlayer(next);
  const token = player.tokens[tokenIndex];
  token.progress = move.to;
  next.killTarget = null;
  events.push({ type: 'token_moved', playerId: player.id, color: player.color, tokenIndex, from: move.from, to: move.to });

  let extraTurn = next.dice === 6;

  if (move.to === HOME_PROGRESS) {
    events.push({ type: 'token_home', playerId: player.id, color: player.color, tokenIndex });
    extraTurn = true;
    if (player.tokens.every((candidate) => candidate.progress === HOME_PROGRESS)) {
      next.phase = 'finished';
      next.winnerId = player.id;
      next.dice = null;
      next.validMoves = [];
      events.push({ type: 'player_won', playerId: player.id, color: player.color, name: player.name });
      events.push({ type: 'game_completed', winnerId: player.id, color: player.color, name: player.name });
      return { ok: true, state: next, events };
    }
  }

  const absolute = absolutePosition(player.color, move.to);
  if (absolute !== null && !isSafeSquare(absolute)) {
    for (const opponent of next.players) {
      if (opponent.color === player.color) continue;
      opponent.tokens.forEach((victim, victimIndex) => {
        if (absolutePosition(opponent.color, victim.progress) === absolute) {
          victim.progress = BASE;
          next.killRoll = null; // the next kill gets its own chance
          extraTurn = true;
          events.push({
            type: 'token_captured',
            playerId: player.id,
            color: player.color,
            victimColor: opponent.color,
            victimTokenIndex: victimIndex,
          });
        }
      });
    }
  }

  if (extraTurn) {
    if (next.dice !== 6) next.consecutiveSixes = 0;
    next.phase = 'rolling';
    next.dice = null;
    next.validMoves = [];
    events.push({ type: 'extra_turn', playerId: player.id, color: player.color });
  } else {
    advanceTurn(next, events);
  }
  return { ok: true, state: next, events };
}

function advanceTurn(state, events) {
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  state.phase = 'rolling';
  state.dice = null;
  state.validMoves = [];
  state.consecutiveSixes = 0;
  state.killRoll = null;
  state.killTarget = null;
  state.turn += 1;
  const player = currentPlayer(state);
  events.push({ type: 'turn_changed', playerId: player.id, color: player.color, turn: state.turn });
}

// Takes a player who left out of a running game, tokens and all. The last
// player still in the game wins.
export function removePlayer(state, playerId) {
  if (state.phase === 'finished') return fail(state, 'Game is over');
  const index = state.players.findIndex((player) => player.id === playerId);
  if (index < 0) return fail(state, 'Player not found');
  const next = clone(state);
  const events = [];
  next.players.splice(index, 1);
  if (next.players.length === 1) {
    const [winner] = next.players;
    next.currentPlayerIndex = 0;
    next.phase = 'finished';
    next.winnerId = winner.id;
    next.dice = null;
    next.validMoves = [];
    events.push({ type: 'player_won', playerId: winner.id, color: winner.color, name: winner.name });
    events.push({ type: 'game_completed', winnerId: winner.id, color: winner.color, name: winner.name });
  } else if (index <= next.currentPlayerIndex) {
    const wasTheirTurn = index === next.currentPlayerIndex;
    next.currentPlayerIndex = (next.currentPlayerIndex - 1 + next.players.length) % next.players.length;
    if (wasTheirTurn) advanceTurn(next, events);
  }
  return { ok: true, state: next, events };
}
