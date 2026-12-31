import { it, expect } from "vitest";
import { advance, replay, statistics } from "../src/game/resolve";
import {
  attacks,
  blockedReason,
  danger,
  destinations,
  legalMoves,
} from "../src/game/moves";
import { forecast, generator, ring, schedule } from "../src/game/schedule";
import {
  initial,
  remaining,
  finalIsland,
  square,
  coord,
  squares,
  type Position,
  type Piece,
  type Side,
  type Move,
} from "../src/game/state";

function fixture(
  pieces: Record<string, Piece>,
  turn: Side = "white",
  round = 1,
  holes: string[] = [],
): Position {
  const board: (Piece | null)[] = Array(64).fill(null);
  for (const [name, piece] of Object.entries(pieces))
    board[square(name)] = piece;
  const plan = schedule(11);
  const due = plan.due.slice();
  for (const name of holes) due[square(name)] = 0;
  return {
    board,
    turn,
    round,
    schedule: { ...plan, due },
    completed: round - 1,
    result: null,
  };
}
const move = (s: string) => ({
  from: square(s.slice(0, 2)),
  to: square(s.slice(2)),
});
const options = (p: Position, name: string) =>
  destinations(p, square(name)).map(coord).sort();

it("starts in standard orientation and rejects invalid moves and passes", () => {
  const p = initial(schedule(0));
  expect(squares.map(coord).map(square)).toEqual(squares);
  expect(p.board.join("")).toBe("RNBQKBNRPPPPPPPPpppppppprnbqkbnr");
  expect(legalMoves(p)).toHaveLength(20);
  expect(() => advance(p)).toThrow();
  expect(() => advance(p, move("b7b5"))).toThrow();
  const next = advance(p, move("e2e4")).position;
  expect(p.board[square("e2")]).toBe("P");
  expect(next.turn).toBe("black");
  expect(options(next, "e7")).toEqual(["e5", "e6"]);
  expect(() => schedule(-1)).toThrow();
  expect(() => square("j9")).toThrow();
});

it("stops rays at the first hole, ally and capture and allows knight jumps", () => {
  const p = fixture(
    { d4: "Q", d2: "r", g4: "P", f6: "b", c3: "P" },
    "white",
    1,
    ["d6", "b4", "c5", "f2"],
  );
  const line = ["d2", "d3", "d5", "c4", "e4", "f4"].sort();
  const diag = ["e5", "f6", "e3"].sort();
  expect(options(p, "d4")).toEqual([...line, ...diag].sort());
  for (const [piece, expected] of [
    ["B", diag],
    ["R", line],
  ] as const) {
    const board = p.board.slice();
    board[square("d4")] = piece;
    expect(options({ ...p, board }, "d4")).toEqual(expected);
  }
  expect(
    options(
      fixture({ a1: "N", a2: "P" }, "white", 1, ["b1", "b2", "c2"]),
      "a1",
    ),
  ).toEqual(["b3"]);
  expect(blockedReason(initial(schedule(5)), square("a1"))).toBe("surrounded");
  expect(
    blockedReason(fixture({ a1: "K" }, "white", 1, ["a2", "b2", "b1"]), 0),
  ).toBe("isolated");
});

it("checks pawn paths, diagonal attacks and both promotions", () => {
  for (const h of ["c3", "c4"])
    expect(options(fixture({ c2: "P" }, "white", 1, [h]), "c2")).not.toContain(
      "c4",
    );
  const p = fixture({ c2: "P", c3: "n", d3: "b", b2: "p" });
  expect(options(p, "c2")).toEqual(["d3"]);
  expect([...attacks(p, "white")].map(coord)).toEqual(["b3", "d3"]);
  expect(
    options(fixture({ c7: "p", c6: "N", b6: "P" }, "black"), "c7"),
  ).toEqual(["b6"]);
  for (const [who, piece, path, out] of [
    ["white", "P", "b7b8", "Q"],
    ["black", "p", "b2b1", "q"],
  ] as const) {
    const m = move(path);
    const result = advance(
      fixture({ e1: "K", e8: "k", [path.slice(0, 2)]: piece }, who),
      m,
    );
    expect(result.position.board[m.to]).toBe(out);
    expect(result.events[0]).toMatchObject({ promoted: true });
  }
  const double = advance(fixture({ e2: "P", d4: "p", e8: "k" }), move("e2e4"));
  expect(options(double.position, "d4")).toEqual(["d3"]);
});

it("permits danger, adjacent kings and ignoring threats, never castling", () => {
  const p = fixture({ e1: "K", h1: "R", e3: "k", a1: "r" });
  expect(options(p, "e1")).toContain("e2");
  expect(options(p, "e1")).not.toContain("g1");
  expect(options(p, "h1")).toContain("h8");
  expect(danger(p, move("e1f1")).attacked).toBe(true);
  const adjacent = advance(p, move("e1e2")).position;
  expect(advance(adjacent, move("e3e2")).position.result?.winner).toBe("black");
});

it("resolves captures before waves and accounts for surviving tiles and lost pieces", () => {
  const p = fixture({ e1: "K", e2: "r", f6: "k" }, "black", 9);
  const taken = advance(p, move("e2e1"));
  expect(taken.events.map((e) => e.type)).toEqual(["move", "end"]);
  expect(taken.position.result).toEqual({
    cause: "capture",
    winner: "black",
    square: square("e1"),
  });
  expect(remaining(taken.position)).toBe(48);
  const other = advance(
    fixture({ e1: "B", c3: "K", e2: "r", f6: "k" }, "black", 9),
    move("e2e1"),
  );
  expect(other.position.round).toBe(10);
  expect(other.position.board[square("e1")]).toBeNull();
  expect(statistics(other.events)).toEqual({
    captures: { black: 1, white: 0 },
    lost: { black: 1, white: 0 },
  });
});

it("evaluates both kings together and preserves the ending round", () => {
  for (const [king, winner] of [
    ["e8", null],
    ["f6", "black"],
  ] as const) {
    const p = fixture({ e1: "K", [king]: "k", b2: "r" }, "black", 9);
    const { position } = advance(p, move("b2b3"));
    expect(position.result).toMatchObject({
      winner,
      cause: winner ? "fall" : "both",
    });
    expect(position.round).toBe(9);
    expect(remaining(position)).toBe(36);
  }
  const p = fixture({ d4: "K", e5: "k" }, "black", 24);
  expect(finalIsland(p)).toBe(true);
  const end = advance(p, move("e5d5")).position;
  expect(end.result?.cause).toBe("both");
  expect(remaining(end)).toBe(0);
  expect(() => advance(end)).toThrow();
});

it("auto-passes one side, Black into a wave and both across rounds", () => {
  const p = fixture({ a1: "K", e8: "k" }, "white", 1, ["a2", "b2", "b1"]);
  expect(advance(p).position.turn).toBe("black");
  const blocked = ["a4", "a6", "b4", "b5", "b6"];
  const black = fixture({ d4: "K", a5: "k" }, "black", 3, blocked);
  expect(advance(black).position.result?.winner).toBe("white");
  const both = fixture({ a1: "K", h8: "k" }, "white", 1, [
    "a2",
    "b1",
    "b2",
    "g7",
    "g8",
    "h7",
  ]);
  const done = advance(both);
  expect(done.events.filter((e) => e.type === "pass")).toHaveLength(
    done.position.round * 2,
  );
  expect(done.position.result?.cause).toBe("both");
});

it("replays a fixed complete transcript exactly", () => {
  const moves = "e2e4 e7e5 f1c4 b8c6 d1f3 g8h6 f3f7 d7d6 f7e8"
    .split(" ")
    .map(move);
  const result = replay(42, moves);
  expect(result.position.result).toMatchObject({
    cause: "capture",
    winner: "white",
  });
  expect(result).toEqual(replay(42, moves));
  expect(result.events.filter((e) => e.type === "wave")).toHaveLength(1);
});

it("checks the v1 schedule and complete replay over 128 islands", () => {
  const fingerprints = new Set<string>();
  for (let seed = 0; seed < 128; seed++) {
    const s = schedule(seed);
    fingerprints.add(s.due.join());
    expect(s.due).toEqual(s.due.slice().reverse());
    expect(["e1", "e8", "d1", "d8"].map((name) => s.due[square(name)])).toEqual(
      [9, 9, 9, 9],
    );
    let p = initial(s);
    const seen = new Set<number>();
    for (const [due, count, left, r] of [
      [3, 8, 56, 0],
      [6, 8, 48, 0],
      [9, 12, 36, 0],
      [12, 10, 26, 1],
      [15, 10, 16, 1],
      [18, 6, 10, 2],
      [21, 6, 4, 2],
      [24, 4, 0, 3],
    ]) {
      const wave = squares.filter((i) => s.due[i] === due);
      expect(wave.length).toBe(count);
      expect(wave.every((i) => ring(i) === r)).toBe(true);
      for (const i of wave) seen.add(i);
      expect(64 - seen.size).toBe(left);
      for (const [offset, warning] of [
        [-2, "outline"],
        [-1, "amber"],
        [0, "critical"],
        [1, undefined],
      ] as const) {
        const q = { ...p, round: due + offset, completed: due + offset - 1 };
        expect(wave.every((i) => forecast(q, i)?.warning === warning)).toBe(
          true,
        );
      }
    }
    const random = generator(seed + 300),
      moves: Move[] = [];
    while (!p.result) {
      const list = legalMoves(p);
      const m = list[Math.floor(random() * list.length)];
      moves.push(m);
      p = advance(p, m).position;
      if (p.round > 24 || moves.length > 48) throw new Error("unbounded play");
    }
    expect(replay(seed, moves).position).toEqual(p);
  }
  expect(fingerprints.size).toBe(128);
});

it("locks the version 1 island layout for seed 42", () => {
  expect(schedule(42).due.join(",")).toMatchInlineSnapshot(
    `"6,6,6,9,9,9,9,9,9,12,15,12,15,12,15,6,3,15,21,18,18,21,15,3,3,12,21,24,24,18,12,3,3,12,18,24,24,21,12,3,3,15,21,18,18,21,15,3,6,15,12,15,12,15,12,9,9,9,9,9,9,6,6,6"`,
  );
});
