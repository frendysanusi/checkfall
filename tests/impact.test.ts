import { it, expect, vi, afterEach } from "vitest";
import { Session } from "../src/app/session";
import { motionFrame, moveMs } from "../src/app/presentation";
import { lessonPosition } from "../src/app/lesson";
import { square } from "../src/game/state";

afterEach(() => vi.useRealTimers());
function setup() {
  vi.useFakeTimers();
  const session = new Session(
    {
      cancel: vi.fn(),
      request: (_id, _p, accept) =>
        accept({ from: square("f6"), to: square("f5") }),
    },
    () => {},
  );
  session.start(42);
  session.position = lessonPosition("blocked");
  return session;
}
function fall(s: Session) {
  s.select(square("c2"));
  s.select(square("c3"));
  // The rook on b2 has a clear route to c2. Both kings are still alive.
  expect(s.phase).toBe("resolving");
}
it("resolves a decisive fall identically after skip, pause, reduced motion or full playback", () => {
  const runs = ["play", "skip", "pause", "reduce"].map((mode) => {
    const s = setup();
    s.reducedMotion = mode === "reduce";
    fall(s);
    vi.advanceTimersByTime(s.reducedMotion ? 100 : 240);
    const seq = s.sequence!;
    expect(seq.decisive).toBe(true);
    expect(seq.falling.size).toBe(12);
    expect(motionFrame(seq, moveMs / 2).lift).toBe(1);
    expect(motionFrame(seq, moveMs + seq.fallMs * 0.3).separation).toBe(0);
    expect(motionFrame(seq, seq.duration).separation).toBeGreaterThan(0.5);
    if (mode === "skip") s.skip();
    if (mode === "pause") {
      s.pause();
      s.resume();
    }
    vi.runAllTimers();
    expect(s.phase).toBe("finished");
    expect(s.position.result?.cause).toBe("fall");
    return s.position;
  });
  for (const r of runs) expect(r).toEqual(runs[0]);
});
it("restarts mid-wave without a late result", () => {
  const s = setup();
  s.teach("blocked");
  s.select(square("e1"));
  s.select(square("e2"));
  vi.advanceTimersByTime(600);
  expect(s.sequence?.fallMs).toBeLessThan(1000);
  s.start(56);
  vi.runAllTimers();
  expect(s.phase).toBe("human");
  expect(s.history).toHaveLength(0);
  expect(s.sequence).toBeUndefined();
});
