import { it, expect, vi } from "vitest";
import { lessonPosition, reply, escape } from "../src/app/lesson";
import { Session } from "../src/app/session";
import { destinations } from "../src/game/moves";
import { advance } from "../src/game/resolve";
import { intact, square, remaining } from "../src/game/state";
import { forecast } from "../src/game/schedule";

it.each(["open", "blocked"] as const)(
  "teaches the %s line with legal moves",
  (step) => {
    const p = lessonPosition(step);
    expect(forecast(p, escape.from)?.warning).toBe("critical");
    expect(
      ["b2", "c2", "d2", "e2", "f2"].every((s) => intact(p, square(s))),
    ).toBe(true);
    const after = advance(p, escape).position;
    expect(destinations(after, square("b2")).includes(escape.to)).toBe(
      step === "open",
    );
    const end = advance(after, reply[step]).position;
    if (step === "open") {
      expect(end.result).toEqual({
        winner: "black",
        cause: "capture",
        square: escape.to,
      });
      expect(remaining(end)).toBe(48);
    } else {
      expect(end.round).toBe(10);
      expect(end.result).toBeNull();
      expect(end.board[escape.to]).toBe("K");
      expect(remaining(end)).toBe(36);
    }
  },
);
it("invalidates paused lesson responses, never requests the bot and resets history", () => {
  vi.useFakeTimers();
  try {
    const bot = { request: vi.fn(), cancel: vi.fn() };
    const s = new Session(bot, () => {});
    for (const step of ["open", "blocked"] as const) {
      s.teach(step);
      s.select(escape.from);
      s.select(square("f2"));
      expect(s.history).toHaveLength(0);
      s.select(escape.to);
      s.pause();
      vi.runAllTimers();
      expect(s.phase).toBe("paused");
      s.resume();
      s.home();
      s.start(99);
      vi.runAllTimers();
      expect(s.history).toEqual([]);
      expect(s.position.board.filter(Boolean)).toHaveLength(32);
      expect(s.position.round).toBe(1);
      expect(s.lesson).toBeNull();
    }
    expect(bot.request).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});
