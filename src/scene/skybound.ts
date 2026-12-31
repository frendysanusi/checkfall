import {
  BoxGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
} from "three";
import { model } from "./models";
import { generator } from "../game/schedule";

// Miniatures behind the title scene share the board's sunlight and camera.
function outcrop(x: number, y: number, z: number, size: number, mill: boolean) {
  const island = model(mill ? "mill" : "spire", (add) => {
    const random = generator(94);
    add(new CylinderGeometry(1.48, 1.26, 0.33, 10), "#5fa365", 0, -0.16, 0);
    add(new CylinderGeometry(1.28, 0.16, 2.6, 9), "#4b5372", 0, -1.57, 0);
    for (let n = 0; n < 10; n++) {
      const a = n * 0.628;
      add(
        new DodecahedronGeometry(0.54).scale(1, 1.6 * random() + 0.8, 1),
        "#505377",
        Math.cos(a),
        -0.7,
        Math.sin(a),
      );
      const px = Math.cos(a) * 1.11,
        pz = Math.sin(a) * 1.11;
      if (pz > 0.3 && Math.abs(px) < 0.7) continue;
      const height = 0.45 + random() * 0.86;
      add(
        new CylinderGeometry(0.038, 0.074, height, 5),
        "#813e40",
        px,
        height * 0.48,
        pz,
      );
      for (let j = 0; j < 3; j++)
        add(
          new CylinderGeometry(0, 0.26 - j * 0.044, height * 0.51, 6),
          ["#17645c", "#30876a", "#75ae68"][j],
          px,
          height * (0.52 + j * 0.216),
          pz,
        );
    }
    if (mill) {
      add(new CylinderGeometry(0.37, 0.54, 1.51, 10), "#ffe7ba", 0, 0.76, 0);
      add(new CylinderGeometry(0, 0.65, 0.79, 10), "#dc3f29", 0, 1.86, 0);
      add(new BoxGeometry(0.24, 0.5, 0.13), "#5b3040", 0, 0.25, 0.48);
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + 0.38;
        add(
          new BoxGeometry(0.17, 0.94, 0.07).rotateZ(angle),
          "#ffedbf",
          -0.62 * Math.sin(angle),
          1.37 + 0.62 * Math.cos(angle),
          0.54,
        );
      }
      add(new IcosahedronGeometry(0.16), "#a42c2e", 0, 1.37, 0.586);
    } else
      for (const offset of [-0.51, 0, 0.51]) {
        const h = offset ? 1.2 : 2.08;
        add(
          new CylinderGeometry(0.27, 0.34, h, 8),
          "#ffdeab",
          offset,
          h / 2,
          0,
        );
        add(
          new CylinderGeometry(0, 0.4, 0.93, 8),
          "#385689",
          offset,
          h + 0.45,
          0,
        );
      }
  });
  island.position.set(x, y, z);
  island.scale.setScalar(size);
  return island;
}
export function skyline() {
  const sky = new Group();
  sky.add(
    outcrop(-1.1, 0.68, -6, 0.78, true),
    outcrop(6.52, 0.92, -4, 0.62, false),
  );
  const mist = model("mist", (add) => {
    const random = generator(105);
    for (let n = 0; n < 55; n++) {
      const radius = 0.55 + random() * 1.7;
      add(
        new DodecahedronGeometry(radius, 1).scale(1.35, 0.68, 1),
        "#fff1d9",
        random() * 19 - 7,
        random() * 1.9 - 3.2,
        -random() * 5 - 4,
      );
    }
  });
  sky.add(mist);
  return sky;
}
