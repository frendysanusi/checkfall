import { square, type Position, type Piece } from "../game/state";
import { schedule } from "../game/schedule";

export type Lesson = "open" | "blocked";
export const escape = { from: square("e1"), to: square("e2") };
export const reply = {
  open: { from: square("b2"), to: square("e2") },
  blocked: { from: square("f6"), to: square("f5") },
};

export function lessonPosition(step: Lesson): Position {
  const board: (Piece | null)[] = Array(64).fill(null);
  board[escape.from] = "K";
  board[square("b2")] = "r";
  board[square("f6")] = "k";
  if (step === "blocked") board[square("c2")] = "P";
  return Object.freeze({
    board: Object.freeze(board),
    turn: "white",
    round: 9,
    completed: 8,
    schedule: schedule(42),
    result: null,
  });
}
