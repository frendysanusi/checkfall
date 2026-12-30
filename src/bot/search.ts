import { legalMoves } from "../game/moves";
import { advance } from "../game/resolve";
import { generator } from "../game/schedule";
import { kind, type Move, type Position } from "../game/state";
import { evaluate, value, win } from "./evaluate";
import type { Difficulty } from "./protocol";

export const budgets = { chill: 60, normal: 250, ruthless: 700 };
type Limit = { nodes?: number; clock?: () => number };
type Entry = {
  depth: number;
  score: number;
  bound: "lower" | "upper" | "exact";
  best: Move;
};
const interrupted = Symbol("budget");
const capacity = 8192;
export function positionKey(p: Position) {
  return [
    p.schedule.version,
    p.schedule.seed,
    p.turn,
    p.round,
    p.completed,
    p.board.map((v) => v ?? ".").join(""),
  ].join("/");
}

function priority(p: Position, m: Move, previous?: Move) {
  if (m.from === previous?.from && m.to === previous.to) return win * 2;
  const target = p.board[m.to],
    piece = kind(p.board[m.from]!);
  const relief = piece === "k" && p.schedule.due[m.from] === p.round ? 5000 : 0;
  const doom = p.schedule.due[m.to] === p.round ? value[piece] : 0;
  return (target ? value[kind(target)] : 0) + relief - doom;
}
function ordered(p: Position, moves: Move[], previous?: Move) {
  return moves.sort(
    (a, b) => priority(p, b, previous) - priority(p, a, previous),
  );
}

export function search(p: Position, difficulty: Difficulty, limit: Limit = {}) {
  const now = limit.clock ?? (() => performance.now());
  const deadline = now() + budgets[difficulty];
  let nodes = 0;
  const check = () => {
    if (limit.nodes !== undefined ? nodes >= limit.nodes : now() >= deadline)
      throw interrupted;
  };
  const table = new Map<string, Entry>();
  const candidates = ordered(p, legalMoves(p));
  if (!candidates.length)
    throw new Error("Search requires a playable position");
  const immediate = candidates.find((m) => p.board[m.to] === "K");
  const result = { move: immediate ?? candidates[0], depth: 0, nodes: 0 };
  if (immediate) return result;

  const visit = (
    state: Position,
    depth: number,
    alpha: number,
    beta: number,
  ): number => {
    check();
    nodes++;
    if (!depth || state.result) return evaluate(state);
    const key = positionKey(state);
    const cached = table.get(key);
    if (cached && cached.depth >= depth) {
      if (cached.bound === "exact") return cached.score;
      if (cached.bound === "lower") alpha = Math.max(alpha, cached.score);
      else beta = Math.min(beta, cached.score);
      if (alpha >= beta) return cached.score;
    }
    const low = alpha,
      high = beta,
      max = state.turn === "black";
    let score = max ? -Infinity : Infinity;
    const moves = ordered(state, legalMoves(state), cached?.best);
    let best = moves[0];
    for (const move of moves) {
      check();
      const child = advance(state, move).position;
      const v = visit(child, depth - 1, alpha, beta);
      if (max ? v > score : v < score) {
        best = move;
        score = v;
      }
      if (max) alpha = Math.max(alpha, score);
      else beta = Math.min(beta, score);
      if (alpha >= beta) break;
    }
    if (difficulty === "ruthless" && (cached || table.size < capacity)) {
      const bound = score <= low ? "upper" : score >= high ? "lower" : "exact";
      table.set(key, { score, depth, best, bound });
    }
    return score;
  };
  // Never replace a complete answer with a partially searched root.
  const maxDepth = { chill: 1, normal: 2, ruthless: 8 }[difficulty];
  try {
    for (let depth = 1; depth <= maxDepth; depth++) {
      let best = -Infinity;
      let choice = result.move;
      const sampled: { move: Move; score: number }[] = [];
      for (const move of ordered(p, candidates, result.move)) {
        check();
        const child = advance(p, move).position;
        const score = visit(child, depth - 1, best, Infinity);
        if (difficulty === "chill") sampled.push({ move, score });
        if (score > best) {
          best = score;
          choice = move;
        }
      }
      if (difficulty === "chill" && best < win) {
        sampled.sort((a, b) => b.score - a.score);
        const roll = generator(p.schedule.seed ^ Math.imul(p.round, 7919));
        const pool =
          roll() < 0.16
            ? sampled
            : sampled.filter((item) => item.score >= best - 125).slice(0, 5);
        choice = pool[Math.floor(roll() * pool.length)].move;
      }
      result.depth = depth;
      result.move = choice;
      if (best >= win) break;
    }
  } catch (error) {
    if (error !== interrupted) throw error;
  }
  result.nodes = nodes;
  return result;
}
