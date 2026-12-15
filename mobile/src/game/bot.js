import {
  BASE,
  HOME_PROGRESS,
  LAST_TRACK_PROGRESS,
  absolutePosition,
  currentPlayer,
  isSafeSquare,
  threatsTo,
} from './engine.js';


function scoreMove(state, move, careAboutDanger) {
  const player = currentPlayer(state);
  let score = move.to * 0.5;
  if (move.from === BASE) score += 30;
  if (move.to === HOME_PROGRESS) score += 45;
  if (move.from <= LAST_TRACK_PROGRESS && move.to > LAST_TRACK_PROGRESS) score += 22;

  const absolute = absolutePosition(player.color, move.to);
  if (absolute !== null) {
    if (isSafeSquare(absolute)) score += 15;
    else {
      for (const opponent of state.players) {
        if (opponent.color === player.color) continue;
        for (const token of opponent.tokens) {
          if (absolutePosition(opponent.color, token.progress) === absolute) score += 55 + token.progress * 0.6;
        }
      }
    }
  }

  if (careAboutDanger) {
    const dangerAfter = threatsTo(state, player.color, move.to).length;
    const dangerBefore = move.from === BASE ? 0 : threatsTo(state, player.color, move.from).length;
    score -= dangerAfter * 20;
    if (dangerBefore > 0 && dangerAfter === 0) score += 18 + move.from * 0.4;
  }
  return score;
}

// Bots always play at Extreme: follow a lined-up kill, otherwise the best
// scored move (captures, safety, escaping danger, progress).
export function chooseBotMove(state) {
  const moves = state.validMoves;
  if (!moves || moves.length === 0) return null;
  if (moves.length === 1) return moves[0].tokenIndex;
  const lined = moves.find((move) => move.tokenIndex === state.killTarget);
  if (lined) return lined.tokenIndex;
  return best(state, moves, true);
}

function best(state, moves, careAboutDanger) {
  let bestMove = moves[0];
  let bestScore = -Infinity;
  for (const move of moves) {
    const score = scoreMove(state, move, careAboutDanger);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove.tokenIndex;
}
