import { breeze } from "./breeze";
import {
  BoxGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Color,
  BufferAttribute,
  DoubleSide,
  SphereGeometry,
} from "three";
import { model } from "./models";
import { generator } from "../game/schedule";

function outcrop(mill: boolean) {
  return model(mill ? "mill" : "ruin", (add) => {
    const rnd = generator(mill ? 146 : 40);
    add(new CylinderGeometry(1.48, 1.26, 0.33, 12), "#7caf48", 0, -0.16, 0);
    add(new CylinderGeometry(1.28, 0.12, 2.88, 9), "#54577c", 0, -1.62, 0);
    for (let n = 0; n < 14; n++) {
      const a = (n * Math.PI) / 7;
      const x = Math.cos(a),
        z = Math.sin(a);
      const length = 0.75 + rnd() * 1.42;
      add(
        new CylinderGeometry(0.5, 0.15, length, 5).rotateZ(x * -0.08),
        ["#4b4c75", "#545678", "#657798"][n % 3],
        x * 0.94,
        -length * 0.5 - 0.18,
        z * 0.94,
      );
      add(
        new DodecahedronGeometry(0.37).scale(1, 0.52, 1),
        "#74a742",
        x * 1.08,
        -0.095,
        z * 1.08,
      );
      if (z > 0.28 && Math.abs(x) < 0.78) continue;
      const h = 0.35 + rnd() * 0.92;
      add(
        new CylinderGeometry(0.035, 0.067, h, 5),
        "#733f40",
        x * 1.1,
        h * 0.47,
        z * 1.1,
      );
      if (n % 3 === 0) {
        for (let j = 0; j < 6; j++) {
          const a = j * 2.4;
          add(
            new DodecahedronGeometry(0.182 + j * 0.019),
            ["#ff9aa0", "#ffa6ab", "#ffd6ce"][j % 3],
            x * 1.1 + 0.188 * Math.cos(a),
            h * (0.8 + j * 0.077),
            z * 1.1 + 0.182 * Math.sin(a),
          );
        }
        continue;
      }
      for (let j = 0; j < 3; j++) {
        const pine = ["#146057", "#2f916d", "#82bb54"];
        const amber = ["#bf5533", "#ef8a2f", "#ffca53"];
        add(
          new CylinderGeometry(0, 0.27 - j * 0.044, h * 0.59, 7),
          (n % 4 ? pine : amber)[j],
          x * 1.1,
          h * (0.54 + j * 0.21),
          z * 1.1,
        );
      }
    }
    if (mill) {
      add(new CylinderGeometry(0.355, 0.545, 1.53, 12), "#ffe5b5", 0, 0.76, 0);
      for (let i = 0; i < 4; i++)
        add(
          new CylinderGeometry(0.07 + 0.155 * i, 0.244 + 0.155 * i, 0.244, 12),
          i === 3 ? "#bc3824" : "#e94c2c",
          0,
          2.18 - i * 0.218,
          0,
        );
      add(new IcosahedronGeometry(0.09), "#ffd750", 0, 2.35, 0);
      add(new BoxGeometry(0.26, 0.5, 0.18), "#582e38", 0, 0.25, 0.46);
      for (const sign of [-1, 1]) {
        add(
          new BoxGeometry(0.12, 0.23, 0.06).rotateY(sign * 0.63),
          "#573146",
          sign * 0.259,
          0.85,
          0.355,
        );
        add(
          new BoxGeometry(0.17, 0.023, 0.08).rotateY(sign * 0.63),
          "#c44932",
          sign * 0.259,
          0.735,
          0.369,
        );
      }
    } else {
      // Broken arcade, surviving pillars and a tiled watchtower.
      for (let n = -1; n <= 1; n++) {
        const h = n === 1 ? 0.68 : 1.55;
        add(
          new CylinderGeometry(0.148, 0.18, h, 8),
          "#f7d39d",
          n * 0.6,
          h / 2,
          0.45,
        );
        for (const y of [0.1, h - 0.05])
          add(new BoxGeometry(0.4, 0.15, 0.4), "#e6b985", n * 0.6, y, 0.45);
      }
      add(new BoxGeometry(1.13, 0.24, 0.48), "#ffe3ad", -0.32, 1.7, 0.45);
      add(
        new CylinderGeometry(0.36, 0.49, 2.18, 8),
        "#ffdfac",
        0.21,
        1.09,
        -0.4,
      );
      add(new CylinderGeometry(0, 0.545, 1.08, 8), "#316488", 0.21, 2.72, -0.4);
      add(
        new CylinderGeometry(0.025, 0.025, 0.68, 5),
        "#b88054",
        0.21,
        3.26,
        -0.4,
      );
      add(new BoxGeometry(0.56, 0.24, 0.035), "#db462f", 0.49, 3.46, -0.4);
      for (let i = 0; i < 3; i++)
        add(
          new BoxGeometry(0.089, 0.25, 0.09).rotateY(i * 0.72),
          "#453958",
          0.21 + 0.39 * Math.sin(i * 0.72),
          1.89,
          -0.4 + 0.39 * Math.cos(i * 0.72),
        );
    }
    for (let i = 0; i < 44; i++) {
      const a = rnd() * 6.28;
      const radius = 0.66 + rnd() * 0.68;
      add(
        new IcosahedronGeometry(0.04 + rnd() * 0.04),
        i % 3 ? "#fbea85" : "#fffde4",
        Math.sin(a) * radius,
        0.075,
        Math.cos(a) * radius,
      );
    }
  });
}

function millSails() {
  return model("sails", (add) => {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      add(
        new BoxGeometry(0.055, 1.19, 0.046).rotateZ(a),
        "#744336",
        -0.58 * Math.sin(a),
        0.58 * Math.cos(a),
        0,
      );
      for (let n = 0; n < 6; n++) {
        const r = 0.44 + 0.124 * n,
          w = 0.16 + 0.023 * n;
        add(
          new BoxGeometry(w, 0.115, 0.04).rotateZ(a),
          n === 5 ? "#e35632" : "#fff3cf",
          -r * Math.sin(a) + w * 0.46 * Math.cos(a),
          r * Math.cos(a) + w * 0.46 * Math.sin(a),
          0.028,
        );
      }
    }
    add(new DodecahedronGeometry(0.161), "#902b24", 0, 0, 0.038);
    add(new IcosahedronGeometry(0.076), "#ffe693", 0, 0, 0.157);
  });
}

// Stand-alone curved sheets with an opaque lip and a transparent tail.
function cascade(seed: number) {
  const group = new Group();
  const geo = new PlaneGeometry(1, 1, 6, 16);
  const pos = geo.getAttribute("position");
  const tint = [];
  for (let i = 0; i < pos.count; i++) {
    const v = 0.5 - pos.getY(i),
      u = pos.getX(i);
    pos.setXYZ(
      i,
      u * (0.42 + 0.13 * v),
      0.034 - 4.2 * v * v,
      0.78 + 1.33 * (1 - Math.exp(-5 * v)) + 0.09 * v,
    );
    const c = new Color(i % 7 === 1 || i % 7 === 5 ? "#f1ffff" : "#56e5ee");
    tint.push(c.r, c.g, c.b, 1 - v ** 3);
  }
  geo.setAttribute("color", new BufferAttribute(new Float32Array(tint), 4));
  group.add(
    new Mesh(
      geo,
      new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        side: DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  const random = generator(seed);
  const mist: Mesh = model("spray" + seed, (add) => {
    for (let i = 0; i < 20; i++)
      add(
        new SphereGeometry(random() * 0.29 + 0.06, 8, 6),
        "#d7f9f7",
        random() * 0.85 - 0.425,
        random() * 0.57 - 0.28,
        random() * 0.45 - 0.21,
      );
  });
  mist.material = new MeshBasicMaterial({
    color: 0xe4fcff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  mist.position.set(0, -3.78, 2.11);
  group.add(mist);
  const drops = model("drops" + seed, (add) => {
    for (let i = 0; i < 21; i++)
      add(
        new IcosahedronGeometry(0.016 + random() * 0.024).scale(1, 2.5, 1),
        "#c9ffff",
        random() * 0.64 - 0.32,
        -random() * 2.75,
        2 + random() * 0.15,
      );
  });
  group.add(drops);
  return {
    group,
    move: (seconds: number) => {
      drops.position.y = -0.16 - ((seconds * 1.6) % 1);
      for (let i = 0; i < pos.count; i++) {
        const v = Math.floor(i / 7) / 16;
        const lateral = Math.sin(v * 11 - seconds * 3.6 + seed) * 0.057 * v;
        pos.setX(i, ((i % 7) / 6 - 0.5) * (0.42 + 0.13 * v) + lateral);
      }
      pos.needsUpdate = true;
      mist.scale.setScalar(0.95 + 0.1 * Math.sin(seconds * 2 + seed));
    },
  };
}

function floatingIsland(mill: boolean) {
  const group = new Group();
  const water = cascade(mill ? 12 : 29);
  group.add(outcrop(mill), water.group);
  const blades = mill ? millSails() : null;
  if (blades) {
    blades.position.set(0, 1.39, 0.56);
    group.add(blades);
  }
  return {
    group,
    update: (t: number) => {
      if (blades) blades.rotation.z = 0.43 - t * 0.49;
      water.move(t);
    },
  };
}

export function skyline() {
  const root = new Group();
  const left = floatingIsland(true),
    right = floatingIsland(false);
  const air = breeze();
  root.add(left.group, right.group, air.root);
  const cloud = model("clouds", (add) => {
    const random = generator(42);
    for (let i = 0; i < 65; i++) {
      const r = 0.3 + random() * 1.24;
      add(
        new SphereGeometry(r, 16, 10).scale(1.7, 0.67, 1),
        "#fff1dc",
        random() * 22 - 8,
        random() * 1.25 - 3.3,
        -random() * 4 - 5,
      );
    }
  });
  // Diffuse sunlit banks recede into the atmospheric layer behind the islands.
  const haze: Mesh = cloud;
  haze.material = new MeshBasicMaterial({
    color: 0xffefd6,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const bird = new Group();
  const wings = [-1, 1].map((sign) => {
    const wing = model("wing" + sign, (add) => {
      add(
        new DodecahedronGeometry(0.19)
          .scale(1.57, 0.15, 0.5)
          .rotateZ(sign * 0.16),
        "#fdf9ea",
        sign * 0.265,
        0.03,
        0,
      );
      add(
        new IcosahedronGeometry(0.12)
          .scale(1.52, 0.18, 0.5)
          .rotateZ(-sign * 0.2),
        "#254261",
        sign * 0.55,
        0.055,
        -0.03,
      );
    });
    bird.add(wing);
    return wing;
  });
  bird.add(
    model("bird", (add) =>
      add(
        new SphereGeometry(0.104, 10, 6).scale(0.8, 0.8, 2),
        "#ffe5bc",
        0,
        0,
        0,
      ),
    ),
  );
  root.add(cloud, bird);
  let detailed = true;
  const place = (home: boolean, halfWidth: number) => {
    air.place(home, halfWidth, detailed);
    root.visible = home || halfWidth > 6.8;
    cloud.visible = home && detailed;
    bird.visible = home;
    if (home) {
      left.group.position.set(-1.18, 0.53, -5.78);
      right.group.position.set(6.46, 0.57, -4.5);
      left.group.scale.setScalar(0.86);
      right.group.scale.setScalar(0.61);
      left.group.rotation.set(0, -0.11, 0);
      right.group.rotation.set(0, -0.55, 0);
    } else {
      for (const { group } of [left, right]) {
        const sign = group === left.group ? -1 : 1;
        group.position.set(
          sign * (4.4 + (halfWidth - 4.4) * 0.54),
          -3.5,
          -3 + sign * 0.95,
        );
        group.rotation.set(-0.32, -sign * 0.42, 0);
        group.scale.setScalar(Math.min(0.63, (halfWidth - 4.5) * 0.155));
      }
    }
  };
  return {
    root,
    place,
    detail: (enabled: boolean) => {
      detailed = enabled;
    },
    animate: (t: number) => {
      air.animate(t);
      left.update(t);
      right.update(t);
      cloud.position.x = Math.sin(t * 0.19) * 0.56;
      const u = (t % 14) / 14;
      bird.position.set(5.4 - u * 12, -2.17 + Math.cos(6 * u) * 0.47, 1.72 + u);
      bird.rotation.set(0.2, -1.21, 0.41 * Math.sin(10 * u));
      wings.forEach(
        (wing, i) =>
          (wing.rotation.z = (i ? 1 : -1) * (0.28 + Math.sin(t * 4) * 0.21)),
      );
    },
  };
}
