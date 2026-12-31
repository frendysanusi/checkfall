import { expect, it } from "vitest";
import { reaction } from "../src/app/reactions";
import { initial, square, type Piece } from "../src/game/state";
import { advance } from "../src/game/resolve";
import { schedule } from "../src/game/schedule";
import { id } from "../src/ui/i18n/id";
import { en } from "../src/ui/i18n/en";

function play(
  pieces: Record<string, Piece>,
  from: string,
  to: string,
  round = 1,
) {
  const board: (Piece | null)[] = Array(64).fill(null);
  for (const [at, piece] of Object.entries(pieces)) board[square(at)] = piece;
  const before = {
    ...initial(schedule(42)),
    board,
    round,
    completed: round - 1,
  };
  const { position, events } = advance(before, {
    from: square(from),
    to: square(to),
  });
  return reaction(before, position, events, []);
}
it("detects safe forks, promotions and escapes while leaving ordinary moves quiet", () => {
  expect(
    play({ a1: "K", b1: "N", b5: "r", d5: "q", h8: "k" }, "b1", "c3"),
  ).toBe("fork");
  expect(
    play({ a1: "K", b1: "N", b5: "r", d5: "q", b4: "p", h8: "k" }, "b1", "c3"),
  ).toBeUndefined();
  expect(play({ a1: "K", b7: "P", h8: "k" }, "b7", "b8")).toBe("glow");
  expect(play({ e1: "K", f6: "k" }, "e1", "e2", 9)).toBe("clutch");
  expect(play({ a1: "K", e2: "P", h8: "k" }, "e2", "e4")).toBeUndefined();
  expect(Object.keys(id.reactions)).toEqual(Object.keys(en.reactions));
});
it("waits for both queens to leave before announcing a trade", () => {
  const board: (Piece | null)[] = Array(64).fill(null);
  for (const [at, piece] of Object.entries({
    a1: "K",
    d1: "Q",
    d6: "q",
    d8: "r",
    h8: "k",
  } as const))
    board[square(at)] = piece;
  const p = { ...initial(schedule(42)), board };
  const take = advance(p, { from: square("d1"), to: square("d6") });
  const answer = advance(take.position, {
    from: square("d8"),
    to: square("d6"),
  });
  expect(reaction(p, take.position, take.events, [])).toBe("queen");
  expect(
    reaction(take.position, answer.position, answer.events, take.events),
  ).toBe("trade");
});
