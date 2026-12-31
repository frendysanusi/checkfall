import { legalMoves } from "../game/moves";
import type { Position, Move } from "../game/state";

export const levels = ["chill", "normal", "ruthless"] as const;
export type Difficulty = (typeof levels)[number];
export type Request = {
  difficulty: Difficulty;
  match: number;
  id: number;
  position: Position;
};
export type Reply = { match: number; id: number; move: Move };

export function fallback(position: Position) {
  const moves = legalMoves(position);
  return moves.find((m) => position.board[m.to] === "K") ?? moves[0];
}
