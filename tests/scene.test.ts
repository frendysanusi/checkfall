import { it, expect } from "vitest";
import { opening, duration } from "../src/scene/opening";
import { court } from "../src/scene/court";
import { initial } from "../src/game/state";
import { schedule } from "../src/game/schedule";
import { InstancedMesh } from "three";
it("detaches the helmet briefly and retires the whole demo fall", () => {
  const demo = opening();
  const fall = demo.group.children.at(-1)!;
  demo.animate(2.22);
  expect(fall.children[0].position.y).toBeLessThan(-0.7);
  expect(fall.children[2].position.y).toBeGreaterThan(0.5);
  demo.animate(duration);
  expect(fall.visible).toBe(false);
});
it("removes extinct batches including contact shadows and restores all pieces", () => {
  const field = court();
  const p = initial(schedule(142));
  const count = () =>
    field.group.children.reduce(
      (sum, obj) => sum + (obj as InstancedMesh).count,
      0,
    );
  field.show(p);
  expect(count()).toBe(64 + 32 + 32);
  field.show({ ...p, completed: 21, round: 22, board: Array(64).fill(null) });
  expect(count()).toBe(4);
  field.show(p);
  expect(count()).toBe(128);
});
