import {
  Group,
  Mesh,
  InstancedMesh,
  Object3D,
  IcosahedronGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { generator } from "../game/schedule";
import { model } from "./models";

function cloudling() {
  return model("cloudling", (add) => {
    const puff = (
      x: number,
      y: number,
      z: number,
      r: number,
      c = "#fff9ef",
      sx = 1,
      sy = 1,
      sz = 1,
    ) => add(new SphereGeometry(r, 12, 8).scale(sx, sy, sz), c, x, y, z);
    puff(0, 0, 0, 0.47, "#fff5ed", 1.48, 0.75, 0.85);
    puff(-0.08, 0.16, 0, 0.46);
    for (const sign of [-1, 1]) {
      puff(0.46 * sign, 0.05, 0, 0.29);
      puff(0.185 * sign, 0.106, 0.43, 0.047, "#314466", 1, 1.42, 0.76);
      puff(0.185 * sign - 0.01, 0.123, 0.463, 0.016);
      puff(0.29 * sign, 0.016, 0.388, 0.05, "#ff9999", 1.48, 0.65, 0.72);
    }
    add(
      new TorusGeometry(0.061, 0.013, 5, 10, Math.PI).rotateZ(Math.PI),
      "#562d41",
      0,
      0.063,
      0.46,
    );
    add(
      new IcosahedronGeometry(0.104, 0).scale(0.65, 1.12, 0.65),
      "#ffbe32",
      -0.06,
      0.72,
      0.05,
    );
  });
}

// All particles share one instance buffer. Drift is a pure function of scene time.
export function breeze() {
  const root = new Group(),
    puffs: Mesh[] = [cloudling(), cloudling()];
  const random = generator(175);
  const seeds = Array.from({ length: 40 }, () => ({
    x: random() * 13 - 6,
    y: random() * 6,
    z: random() * 6 - 5,
    phase: random() * 6.28,
  }));
  const petals = new InstancedMesh(
    new IcosahedronGeometry(0.034).scale(0.69, 0.24, 1.8),
    new MeshStandardMaterial({ color: 0xffafa7, roughness: 0.54 }),
    seeds.length,
  );
  petals.frustumCulled = false;
  const stamp = new Object3D();
  root.add(...puffs, petals);
  let home = false;
  let gap = 0;
  return {
    root,
    place: (demo: boolean, halfWidth: number, detail: boolean) => {
      home = demo;
      gap = halfWidth;
      root.visible = detail && (demo || halfWidth > 7.4);
      petals.visible = demo;
    },
    animate: (t: number) => {
      if (!root.visible) return;
      puffs.forEach((p, i) => {
        const sign = i ? 1 : -1;
        const bob = 0.12 * Math.sin(t * 1.3 + i * 2);
        if (home) {
          p.position.set(
            i ? 3.96 : -1.2,
            (i ? 1.87 : 2.72) + bob,
            i ? 0.54 : -2.85,
          );
          p.rotation.set(
            -0.21,
            -0.49 + 0.12 * Math.sin(t * 0.7),
            0.09 * Math.sin(t * 1.2),
          );
          p.scale.setScalar(i ? 0.74 : 0.61);
        } else {
          p.position.set(
            sign * (4.8 + (gap - 4.8) * 0.55),
            -2 + bob,
            2.22 + i * 0.62,
          );
          p.rotation.set(-0.76, 0, bob);
          p.scale.setScalar(0.67);
        }
      });
      if (!home) return;
      seeds.forEach(({ x, y, z, phase }, i) => {
        const f = ((y + t * 0.48) % 6) / 6;
        stamp.position.set(
          x + f * 3 + Math.sin(phase + t) * 0.51,
          3.5 - f * 6,
          z + 0.44 * Math.cos(phase + t),
        );
        stamp.rotation.set(t * 1.8 + phase, phase + t, t * 0.7);
        stamp.scale.setScalar(Math.sin(Math.PI * f));
        stamp.updateMatrix();
        petals.setMatrixAt(i, stamp.matrix);
      });
      petals.instanceMatrix.needsUpdate = true;
    },
  };
}
