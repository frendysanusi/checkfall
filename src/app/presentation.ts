import type { GameEvent } from "../game/resolve";
import type { Position } from "../game/state";

export const moveMs = 230;
export function presentation(before: Position, events: GameEvent[]) {
  const action = events.find((e) => e.type === "move")!;
  const waves = events.filter((e) => e.type === "wave");
  const decisive = waves.some((w) =>
    w.tiles.some((t) => t.piece?.toLowerCase() === "k"),
  );
  const fallMs = decisive ? 1550 : 850;
  // Forced pass chains can remove several rings without another decision.
  const falling = new Map(
    waves.flatMap((w) => w.tiles.map((t) => [t.at, t.piece] as const)),
  );
  return {
    before,
    action,
    falling,
    decisive,
    fallMs,
    duration: moveMs + (waves.length ? fallMs : 0),
  };
}
export type Presentation = ReturnType<typeof presentation>;
export function motionFrame(sequence: Presentation, ms: number) {
  const u = Math.min(1, Math.max(0, ms / moveMs));
  const f = Math.max(0, Math.min(1, (ms - moveMs) / sequence.fallMs));
  const drop = Math.max(0, (f - 0.24) / 0.76);
  const quake = Math.sin(Math.min(1, f / 0.48) * Math.PI) * (1 - f);
  return {
    travel: u * u * (3 - 2 * u),
    lift: 4 * u * (1 - u),
    f,
    drop,
    quake,
    shake: Math.sin(ms * 0.092) * quake * 0.046,
    y: -16 * drop * drop,
    separation: Math.max(0, drop - 0.17),
  };
}
