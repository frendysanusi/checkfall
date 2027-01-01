import { it, expect } from "vitest";
import { Quality } from "../src/scene/quality";
it("ignores stalls, cuts detail on pressure and waits for sustained recovery", () => {
  const q = new Quality();
  for (let i = 0; i < 20; i++) q.sample(700);
  for (let i = 0; i < 9; i++) q.sample(43);
  expect(q.low).toBe(false);
  expect(q.sample(43)).toBe(true);
  for (let i = 0; i < 99; i++) q.sample(16);
  expect(q.low).toBe(true);
  expect(q.sample(16)).toBe(true);
  expect(q.low).toBe(false);
});
