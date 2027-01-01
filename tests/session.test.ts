import { expect, it, afterEach, beforeEach, vi } from "vitest";
import { Bot } from "../src/bot/client";
import { Session, earnedKnight } from "../src/app/session";
import { initial, square, type Piece } from "../src/game/state";
import { schedule } from "../src/game/schedule";
import { advance } from "../src/game/resolve";
import { validMove } from "../src/game/moves";
import { en } from "../src/ui/i18n/en";
import { id } from "../src/ui/i18n/id";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});
const move = { from: square("e2"), to: square("e4") };
const reply = { from: square("b7"), to: square("b5") };
const p = advance(initial(schedule(1)), move).position;

function setup() {
  const workers: Worker[] = [];
  const bot = new Bot(() => {
    const worker = {
      terminate: vi.fn(),
      postMessage: vi.fn(),
    } as unknown as Worker;
    workers.push(worker);
    return worker;
  });
  const send = (data: unknown, index = workers.length - 1) =>
    workers[index].onmessage!(new MessageEvent("message", { data }));
  const s = new Session(bot, () => {});
  s.start(10);
  return { s, bot, workers, send };
}

it.each(["silent", "timeout", "error", "illegal"])(
  "falls back once on %s",
  (mode) => {
    const { bot, workers, send } = setup();
    const accept = vi.fn();
    bot.request(7, p, accept);
    if (mode !== "silent") send("ready");
    if (mode === "illegal") send({ id: 1, match: 7, move });
    if (mode === "error")
      workers[0].onerror!({ preventDefault: vi.fn() } as unknown as ErrorEvent);
    vi.advanceTimersByTime(3000);
    send({ id: 1, match: 7, move: reply });
    expect(accept).toHaveBeenCalledTimes(1);
    expect(validMove(p, accept.mock.calls[0][0])).toBe(true);
  },
);
it("rejects stale, mismatched and duplicate worker responses", () => {
  const { bot, send } = setup();
  const accept = vi.fn();
  bot.request(4, p, accept);
  send("ready");
  send({ id: 2, match: 4, move: reply });
  send({ id: 1, match: 3, move: reply });
  expect(accept).not.toHaveBeenCalled();
  for (let i = 0; i < 2; i++) send({ id: 1, match: 4, move: reply });
  expect(accept).toHaveBeenCalledExactlyOnceWith(reply);
});

it.each(["restart", "home", "pause"])(
  "cancels search on %s, including same-seed restart",
  (action) => {
    const { s, send } = setup();
    send("ready");
    s.select(move.from);
    s.select(move.to);
    vi.advanceTimersByTime(900);
    expect(s.phase).toBe("bot");
    if (action === "restart") s.start(10);
    if (action === "home") s.home();
    if (action === "pause") s.pause();
    const snapshot = s.position;
    send({ id: 1, match: 1, move: reply }, 0);
    vi.advanceTimersByTime(5000);
    expect(s.position).toBe(snapshot);
    if (action === "restart") expect(s.history).toEqual([]);
    if (action === "pause") {
      s.resume();
      send("ready");
      send({ id: 2, match: 2, move: reply });
      vi.advanceTimersByTime(900);
      expect(s.phase).toBe("human");
      expect(s.history).toHaveLength(2);
    }
  },
);

it("freezes presentation and ignores extra taps", () => {
  const { s } = setup();
  s.select(move.from);
  s.select(move.to);
  s.select(square("a2"));
  expect(s.selected).toBeNull();
  s.pause();
  vi.advanceTimersByTime(9999);
  expect(s.phase).toBe("paused");
  s.resume();
  vi.advanceTimersByTime(900);
  expect(s.phase).toBe("bot");
});

it("only awards a title with one surviving white knight and a victory", () => {
  const board: (Piece | null)[] = ["K", "N", "q"];
  const won = {
    ...p,
    board,
    result: { cause: "capture", winner: "white", square: 0 },
  } as const;
  expect(earnedKnight(won)).toBe(true);
  expect(earnedKnight({ ...won, board: ["K", "P", "N"] })).toBe(false);
  expect(earnedKnight({ ...p, board })).toBe(false);
});
it("ships matching translation keys", () => {
  expect(Object.keys(id).sort()).toEqual(Object.keys(en).sort());
  expect(Object.keys(id.pieces).sort()).toEqual(Object.keys(en.pieces).sort());
});

it("discards an interrupted presentation timer on restart", () => {
  const { s } = setup();
  s.select(move.from);
  s.select(move.to);
  s.start(42);
  vi.runAllTimers();
  expect(s.position).toEqual(initial(schedule(42)));
  expect(s.phase).toBe("human");
});
