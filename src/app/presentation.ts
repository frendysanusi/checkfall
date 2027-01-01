import type { GameEvent } from "../game/resolve";
import type { Position } from "../game/state";

import { file, rank, kind } from "../game/state";
export function smooth(x: number) {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
}
export function presentation(before: Position, events: GameEvent[]) {
  const action = events.find((e) => e.type === "move")!;
  const { from, to } = action.move;
  const dx = file(to) - file(from),
    dz = rank(from) - rank(to);
  const distance = Math.hypot(dx, dz);
  const knight = kind(action.piece) === "n";
  const steps = knight ? 2 : Math.ceil(distance / 0.5);
  const moveMs =
    (knight ? 810 : Math.min(1300, 480 + distance * 180)) +
    (action.captured ? 90 : 0);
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
    dx,
    dz,
    distance,
    steps,
    moveMs,
    knight,
    falling,
    decisive,
    fallMs,
    duration: moveMs + (waves.length ? fallMs : 0),
  };
}
export type Presentation = ReturnType<typeof presentation>;
export function motionFrame(sequence: Presentation, ms: number) {
  const { moveMs } = sequence;
  const u = Math.min(1, Math.max(0, ms / moveMs));
  const f = Math.max(0, Math.min(1, (ms - moveMs) / sequence.fallMs));
  const drop = Math.max(0, (f - 0.24) / 0.76);
  const quake = Math.sin(Math.min(1, f / 0.48) * Math.PI) * (1 - f);
  const stride = Math.max(0, Math.min(1, (u - 0.16) / 0.66));
  const travel =
    stride - (Math.sin(2 * Math.PI * stride) * 0.42) / (2 * Math.PI);
  const stand = smooth(u / 0.16) * (1 - smooth((u - 0.82) / 0.18));
  return {
    u,
    travel,
    stand,
    lift: 4 * travel * (1 - travel),
    f,
    drop,
    quake,
    shake: Math.sin(ms * 0.092) * quake * 0.046,
    y: -16 * drop * drop,
    separation: Math.max(0, drop - 0.17),
  };
}
