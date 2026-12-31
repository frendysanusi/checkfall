import {
  file,
  rank,
  square,
  squares,
  intact,
  type Position,
  type Schedule,
} from "./state";

export const waves = [
  [3, 8],
  [6, 8],
  [9, 12],
  [12, 10],
  [15, 10],
  [18, 6],
  [21, 6],
  [24, 4],
] as const;

export function ring(i: number) {
  return Math.min(file(i), 7 - file(i), rank(i), 7 - rank(i));
}

// Mulberry32. Enumeration and shuffle order are part of the v1 replay format.
export function generator(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function schedule(seed: number): Schedule {
  if (seed >>> 0 !== seed)
    throw new RangeError("Expected an unsigned 32-bit seed");
  const random = generator(seed);
  const shuffled = (items: number[]) => {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  };
  // Lower half represents all 32 rotational pairs, including d1/e8 and e1/d8.
  const pairs = squares.slice(0, 32);
  const outer = pairs.filter((i) => ring(i) === 0);
  const first = outer.filter((i) => rank(i) >= 2);
  const reserved = [square("e1"), square("d1")];
  const order = [
    ...first,
    ...shuffled(
      outer.filter((i) => !first.includes(i) && !reserved.includes(i)),
    ),
    ...reserved,
  ];
  for (const r of [1, 2, 3])
    order.push(...shuffled(pairs.filter((i) => ring(i) === r)));
  const due: number[] = [];
  let next = 0;
  for (const [round, count] of waves) {
    for (let n = 0; n < count / 2; n++) {
      const i = order[next++];
      due[i] = due[63 - i] = round;
    }
  }
  return Object.freeze({ version: 1, seed, due: Object.freeze(due) });
}

export function forecast(p: Position, i: number) {
  if (!intact(p, i)) return null;
  const due = p.schedule.due[i];
  const left = due - p.round + 1;
  return {
    due,
    warning:
      left === 1
        ? "critical"
        : left === 2
          ? "amber"
          : left === 3
            ? "outline"
            : null,
  } as const;
}
