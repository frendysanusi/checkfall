export type Side = "white" | "black";
export type Kind = "p" | "n" | "b" | "r" | "q" | "k";
export type Piece = Kind | Uppercase<Kind>;
export type Board = readonly (Piece | null)[];
export type Move = Readonly<{ from: number; to: number }>;
export type Outcome = Readonly<
  | { cause: "capture"; winner: Side; square: number }
  | { cause: "fall"; winner: Side; square: number }
  | { cause: "both"; winner: null; white: number; black: number }
>;
export type Schedule = Readonly<{
  version: 1;
  seed: number;
  due: readonly number[];
}>;
export type Position = Readonly<{
  board: Board;
  schedule: Schedule;
  round: number;
  completed: number;
  turn: Side;
  result: Outcome | null;
}>;

export const squares = Object.freeze(Array.from({ length: 64 }, (_, i) => i));
export const file = (i: number) => i % 8;
export const rank = (i: number) => Math.floor(i / 8);
export const coord = (i: number) => "abcdefgh"[file(i)] + (rank(i) + 1);
export function square(name: string) {
  if (!/^[a-h][1-8]$/.test(name)) throw new Error("Invalid square: " + name);
  return name.charCodeAt(0) - 97 + 8 * (Number(name[1]) - 1);
}
export const side = (piece: Piece): Side =>
  piece === piece.toUpperCase() ? "white" : "black";
export const kind = (piece: Piece) => piece.toLowerCase() as Kind;
export const opponent = (who: Side) => (who === "white" ? "black" : "white");
export const intact = (p: Position, i: number) =>
  p.schedule.due[i] > p.completed;
export const remaining = (p: Position) =>
  squares.filter((i) => intact(p, i)).length;
export const finalIsland = (p: Position) => !p.result && remaining(p) === 4;

export function initial(schedule: Schedule): Position {
  const back = "RNBQKBNR";
  const board = Array.from(
    back + "P".repeat(8) + ".".repeat(32) + "p".repeat(8) + back.toLowerCase(),
    (c) => (c === "." ? null : (c as Piece)),
  );
  return Object.freeze({
    schedule,
    board: Object.freeze(board),
    round: 1,
    completed: 0,
    turn: "white",
    result: null,
  });
}
