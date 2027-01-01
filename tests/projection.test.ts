import { it, expect } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { projection } from "../src/scene/projection";

it.each([
  [312, 330],
  [382, 597],
  [558, 372],
  [1432, 637],
])(
  "projects every tile center onto the tilted controls at %i × %i",
  (width, height) => {
    for (let edge = 0; edge < 4; edge++) {
      const { span, distance, elevation, scale, offset, focal, fov } =
        projection(width, height, edge);
      const camera = new PerspectiveCamera(fov, width / height, 0.1, 100);
      camera.position.set(
        0,
        distance * Math.sin(elevation),
        distance * Math.cos(elevation),
      );
      camera.lookAt(0, 0, 0);
      camera.setViewOffset(width, height, 0, offset, width, height);
      camera.updateMatrixWorld();
      for (let row = 0; row < span; row++)
        for (let col = 0; col < span; col++) {
          const x = col - (span - 1) / 2,
            z = row - (span - 1) / 2;
          const ndc = new Vector3(x, 0, z).project(camera);
          const angle = Math.PI / 2 - elevation;
          const perspective = focal / (focal - z * scale * Math.sin(angle));
          expect((ndc.x * width) / 2).toBeCloseTo(x * scale * perspective);
          expect((-ndc.y * height) / 2).toBeCloseTo(
            z * scale * Math.cos(angle) * perspective - offset,
          );
          expect(Math.abs(ndc.x)).toBeLessThan(1);
          expect(Math.abs(ndc.y)).toBeLessThan(1);
        }
    }
  },
);
