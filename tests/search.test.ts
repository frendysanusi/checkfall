import { it, expect } from "vitest";
import { levels } from "../src/bot/protocol";
import { positionKey, search } from "../src/bot/search";
import { advance } from "../src/game/resolve";
import { legalMoves, validMove } from "../src/game/moves";
import { initial, square, type Position, type Piece } from "../src/game/state";
import { schedule, generator } from "../src/game/schedule";

function setup(pieces: Record<string, Piece>, round = 9): Position {
  const board: (Piece | null)[] = Array(64).fill(null);
  for (const [name, piece] of Object.entries(pieces))
    board[square(name)] = piece;
  return {
    board,
    round,
    completed: round - 1,
    schedule: schedule(42),
    turn: "black",
    result: null,
  };
}

it.each(levels)("%s always takes a king, even on a critical tile", (level) => {
  const p = setup({ e1: "K", e2: "r", e8: "k" });
  const { move } = search(p, level, { nodes: 0 });
  expect(advance(p, move).position.result?.winner).toBe("black");
});
it.each(["normal", "ruthless"] as const)(
  "%s saves its king instead of taking a queen",
  (level) => {
    const p = setup({ e8: "k", d8: "Q", b2: "K", c4: "r" });
    const { move } = search(p, level, { nodes: 2500 });
    expect(move.from).toBe(square("e8"));
    expect(p.schedule.due[move.to]).toBeGreaterThan(9);
    expect(advance(p, move).position.result).toBeNull();
  },
);
it.each(["normal", "ruthless"] as const)(
  "%s declines a rook capture that falls with a pawn",
  (level) => {
    const p = setup({ e1: "P", e4: "r", f6: "k", b3: "K" });
    const { move } = search(p, level, { nodes: 2000 });
    expect(move.to).not.toBe(square("e1"));
  },
);
it("distinguishes policies and retains the last completed depth on interruption", () => {
  const p = advance(initial(schedule(77)), {
    from: square("e2"),
    to: square("e4"),
  }).position;
  const [chill, normal, hard] = levels.map((level) =>
    search(p, level, { nodes: 5000 }),
  );
  expect(chill.depth).toBe(1);
  expect(normal.depth).toBe(2);
  expect(hard.depth).toBeGreaterThan(2);
  expect(search(p, "ruthless", { nodes: normal.nodes + 1 }).move).toEqual(
    normal.move,
  );
  expect(search(p, "ruthless", { nodes: 5000 })).toEqual(hard);
  let ms = 0;
  const timeout = search(p, "normal", { clock: () => (ms += 300) });
  expect(timeout.depth).toBe(0);
  expect(validMove(p, timeout.move)).toBe(true);
});
it("isolates transpositions by board, schedule, round and side", () => {
  const p = setup({ d4: "K", e5: "k" });
  const keys = [
    p,
    { ...p, turn: "white" as const },
    { ...p, round: 10 },
    { ...p, schedule: schedule(29) },
    setup({ d4: "K", f5: "k" }),
  ].map(positionKey);
  expect(new Set(keys).size).toBe(keys.length);
});
it.each(levels)("%s completes seeded legal matches", (level) => {
  for (const seed of [1, 5, 97]) {
    const pick = generator(seed);
    let p = initial(schedule(seed));
    for (let n = 0; n < 48 && !p.result; n++) {
      const legal = legalMoves(p);
      const m =
        p.turn === "white"
          ? legal[Math.floor(pick() * legal.length)]
          : search(p, level, { nodes: 180 }).move;
      expect(validMove(p, m)).toBe(true);
      p = advance(p, m).position;
    }
    expect(p.result).toBeTruthy();
  }
});
