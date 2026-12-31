import { expect, it } from "vitest";
import { tile } from "../src/scene/models";

it("keeps all basalt variants below the playable plane", () => {
  for (const light of [false, true])
    for (let i = 0; i < 7; i++) {
      const geometry = tile(light, i).geometry;
      geometry.computeBoundingBox();
      // The only raised details are the four 5 mm corner inlays.
      expect(geometry.boundingBox!.max.y).toBeLessThan(0.006);
      expect(geometry.boundingBox!.min.y).toBeGreaterThan(-1.9);
    }
});
