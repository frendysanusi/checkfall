import { attacks, destinations } from "../game/moves";
import {
  kind,
  side,
  squares,
  opponent,
  type Position,
  type Side,
  type Kind,
} from "../game/state";

export const win = 1_000_000;
export const value: Record<Kind, number> = {
  k: win,
  q: 900,
  r: 500,
  b: 320,
  n: 320,
  p: 100,
};

// Value Black positively throughout the tree: automatic passes may give a side two decisions.
function strength(p: Position, who: Side) {
  const threats = attacks(p, opponent(who));
  const active = p.turn === who ? p : { ...p, turn: who };
  let score = 0;
  for (const i of squares) {
    const piece = p.board[i];
    if (!piece || side(piece) !== who) continue;
    const moves = destinations(active, i);
    const time = p.schedule.due[i] - p.round;
    const type = kind(piece);
    if (type === "k") {
      // A king whose enemy is about to act can be taken before any rescue.
      if (threats.has(i)) score -= p.turn === who ? 350 : win / 2;
      const exits = moves.filter(
        (to) => !threats.has(to) && p.schedule.due[to] > p.round,
      );
      score += exits.length * 27 + Math.min(6, time) * 14;
      if (time === 0) score -= p.turn !== who || !exits.length ? 20000 : 850;
      if (time === 1) score -= exits.length ? 190 : 1600;
      continue;
    }
    const usable =
      time === 0
        ? who !== p.turn || !moves.length
          ? 0
          : 0.32
        : time === 1
          ? 0.73
          : 1;
    const exposure = threats.has(i) ? (p.turn === who ? 0.9 : 0.58) : 1;
    const jumpBonus = type === "n" && p.completed >= 3 ? 12 * moves.length : 0;
    score += usable * (value[type] * exposure + moves.length * 3 + jumpBonus);
  }
  return score;
}
export function evaluate(p: Position) {
  if (p.result)
    return p.result.winner === null
      ? 0
      : p.result.winner === "black"
        ? win
        : -win;
  return strength(p, "black") - strength(p, "white");
}
