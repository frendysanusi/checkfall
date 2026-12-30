import {
  file,
  rank,
  intact,
  kind,
  side,
  squares,
  opponent,
  type Move,
  type Side,
  type Position,
} from "./state";

const straight = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
const diagonal = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const around = [...straight, ...diagonal];
const directions = {
  r: straight,
  b: diagonal,
  q: around,
  k: around,
  n: [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ],
};

function targets(p: Position, from: number, attacks: boolean): number[] {
  const piece = p.board[from];
  if (!piece || !intact(p, from)) return [];
  const who = side(piece),
    type = kind(piece);
  const x = file(from),
    y = rank(from);
  const out: number[] = [];
  if (type === "p") {
    const dy = who === "white" ? 1 : -1;
    const ahead = from + 8 * dy;
    if (!attacks && intact(p, ahead) && !p.board[ahead]) {
      out.push(ahead);
      const twice = ahead + 8 * dy;
      if (y === (dy === 1 ? 1 : 6) && intact(p, twice) && !p.board[twice])
        out.push(twice);
    }
    for (const dx of [-1, 1]) {
      const to = ahead + dx;
      if (x + dx < 0 || x + dx > 7 || !intact(p, to)) continue;
      const target = p.board[to];
      if (attacks || (target && side(target) !== who)) out.push(to);
    }
    return out;
  }
  const limit = type === "n" || type === "k" ? 1 : 7;
  for (const [dx, dy] of directions[type]) {
    for (let n = 1; n <= limit; n++) {
      const tx = x + n * dx,
        ty = y + n * dy;
      const to = ty * 8 + tx;
      if (tx < 0 || tx >= 8 || ty < 0 || ty >= 8 || !intact(p, to)) break;
      const target = p.board[to];
      if (attacks || !target || side(target) !== who) out.push(to);
      if (target) break;
    }
  }
  return out;
}

export function destinations(p: Position, from: number) {
  const piece = p.board[from];
  return !p.result && piece && side(piece) === p.turn
    ? targets(p, from, false)
    : [];
}
export function legalMoves(p: Position): Move[] {
  return squares.flatMap((from) =>
    destinations(p, from).map((to) => ({ from, to })),
  );
}
export function validMove(p: Position, move: unknown): move is Move {
  if (!move || typeof move !== "object" || !("from" in move) || !("to" in move))
    return false;
  return (
    typeof move.from === "number" &&
    Number.isInteger(move.from) &&
    typeof move.to === "number" &&
    destinations(p, move.from).includes(move.to)
  );
}
export function attacks(p: Position, by: Side) {
  const map = new Set<number>();
  for (const i of squares) {
    const piece = p.board[i];
    if (piece && side(piece) === by)
      for (const to of targets(p, i, true)) map.add(to);
  }
  return map;
}
export function blockedReason(p: Position, from: number) {
  const piece = p.board[from];
  if (!piece || side(piece) !== p.turn || destinations(p, from).length)
    return null;
  if (kind(piece) === "p") return "pawnBlocked";
  // Compare with an unobstructed board to distinguish broken terrain from friendly pieces.
  const clear = { ...p, board: p.board.map((v, i) => (i === from ? v : null)) };
  return targets(clear, from, false).length ? "surrounded" : "isolated";
}
export function danger(p: Position, { from, to }: Move) {
  const board = p.board.slice();
  const captured = board[to];
  board[to] = board[from];
  board[from] = null;
  const win = captured && kind(captured) === "k";
  return {
    attacked: !win && attacks({ ...p, board }, opponent(p.turn)).has(to),
    falling: !win && p.schedule.due[to] === p.round,
  };
}
