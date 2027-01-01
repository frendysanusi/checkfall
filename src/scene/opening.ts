import {
  BoxGeometry,
  Group,
  IcosahedronGeometry,
  CylinderGeometry,
} from "three";
import { file, rank, squares, type Piece } from "../game/state";
import { generator } from "../game/schedule";
import { figurine, helmet, model, tile } from "./models";

const army: Record<number, Piece> = {
  1: "P",
  3: "N",
  9: "B",
  10: "K",
  12: "p",
  16: "R",
  20: "n",
  25: "p",
  26: "q",
  28: "k",
  35: "r",
};

function garden() {
  // Only dress the outer lip. Actual gameplay keeps every square clear.
  return model("garden", (add) => {
    const random = generator(144);
    for (let i = 0; i < 135; i++) {
      const front = i % 2 === 0;
      const t = random() * 3.88 - 1.42;
      const x = front ? t : -2.465;
      const z = front ? 2.46 : t - 0.94;
      if ((front && x > 1.44) || (!front && z < -1.44)) continue;
      const y = random() * 0.13 - 0.18;
      add(
        new IcosahedronGeometry(random() * 0.083 + 0.068).scale(1, 0.68, 1),
        i % 2 ? "#509955" : "#86be42",
        x,
        y,
        z,
      );
      if (i % 3 === 0) {
        add(
          new CylinderGeometry(0.001, 0.036, 0.15, 4).rotateZ(random() - 0.5),
          "#96c444",
          x,
          y + 0.107,
          z,
        );
        add(
          new IcosahedronGeometry(0.037),
          i % 2 ? "#fdaa2f" : "#fff3d0",
          x,
          y + 0.18,
          z,
        );
      }
      if (i % 7 === 0) {
        const n = 3 + Math.floor(random() * 8);
        for (let k = 0; k < n; k++)
          add(
            new IcosahedronGeometry(0.075 - k * 0.003).scale(1, 1.43, 0.86),
            k % 2 ? "#287662" : "#4b9952",
            x - (front ? 0 : 0.074),
            y - 0.09 * k,
            z + (front ? 0.085 : 0),
          );
      }
    }
  });
}

export function opening() {
  const group = new Group();
  for (const i of squares) {
    if (file(i) >= 5 || rank(i) >= 5 || [0, 4, 32].includes(i)) continue;
    const block = tile((rank(i) + file(i)) % 2 === 1, i % 7);
    block.position.set(file(i) - 2, 0, 2 - rank(i));
    if (army[i]) {
      const piece = figurine(army[i], true);
      piece.rotation.y = army[i] === army[i].toUpperCase() ? -0.16 : -0.82;
      piece.scale.setScalar(i === 10 ? 1.19 : 1.03);
      block.add(piece);
    }
    group.add(block);
  }
  group.add(garden());
  const corner = tile(false, 3),
    pawn = figurine("P", true, true),
    hat = helmet();
  const cracks = model("fracture", (add) => {
    for (let j = 0; j < 6; j++) {
      add(
        new BoxGeometry(0.043, 0.012, 0.236).rotateY(j % 2 ? -0.31 : 0.83),
        "#462839",
        -0.32 + j * 0.059,
        0.009,
        -0.45 + j * 0.17,
      );
    }
  });
  corner.add(cracks);
  const fall = new Group();
  fall.position.set(-2, 0, 2);
  fall.add(corner, pawn, hat);
  const rnd = generator(73);
  const chips = Array.from({ length: 17 }, (_, i) => {
    const mesh = model("chip" + (i % 3), (add) =>
      add(
        new IcosahedronGeometry(0.037 + (i % 3) * 0.018),
        ["#558544", "#e5a666", "#5a4965"][i % 3],
        0,
        0,
        0,
      ),
    );
    fall.add(mesh);
    return { mesh, x: rnd() - 0.5, z: rnd() - 0.5, delay: 0.38 + rnd() * 1.42 };
  });
  group.add(fall);
  return {
    group,
    animate: (seconds: number) => {
      const t = Math.max(0, seconds - 2.25);
      fall.visible = t < 3.25;
      if (!fall.visible) return;
      const elapsed = Math.max(0, t - 1.85);
      const look = Math.min(1, Math.max(0, t - 0.52) * 1.64);
      const tremor = t > 1.2 && elapsed === 0 ? Math.sin(t * 57) * 0.032 : 0;
      corner.position.set(tremor, -5.9 * elapsed ** 2, 0.16 * elapsed);
      corner.rotation.set(elapsed * 1.3, tremor, elapsed * 1.15 + tremor);
      pawn.position.set(tremor, -5.7 * elapsed ** 2, 0.31 * elapsed);
      pawn.rotation.set(
        0.35 * look + elapsed * 1.3,
        -0.68,
        -0.08 * look - tremor,
      );
      const lag = Math.max(0, elapsed - 0.38);
      hat.position.set(
        -0.15 * look,
        0.734 - 0.028 * look - 6.7 * lag ** 2,
        0.18 * look + 0.28 * lag,
      );
      hat.rotation.set(0.32 * look, 0, -0.09 + lag * 2.7);
      for (const { mesh, x, z, delay } of chips) {
        const u = t - delay;
        mesh.visible = u > 0;
        mesh.position.set(
          x * (1.15 + u),
          0.02 + 0.86 * u - 5 * u * u,
          0.51 + z * u,
        );
        mesh.rotation.set(8 * u, x * 6, 5 * u);
      }
    },
  };
}
