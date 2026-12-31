import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kind, side, type Piece } from "../game/state";
import { generator } from "../game/schedule";

type Add = (
  shape: BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
) => void;
const material = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.58,
});
const cache = new Map<string, BufferGeometry>();
export function model(key: string, build: (add: Add) => void) {
  let geometry = cache.get(key);
  if (!geometry) {
    const parts: BufferGeometry[] = [];
    build((shape, hex, x, y, z) => {
      const part = shape.index ? shape.toNonIndexed() : shape;
      const color = new Color(hex);
      const n = part.getAttribute("position").count;
      const colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) color.toArray(colors, i * 3);
      part.setAttribute("color", new BufferAttribute(colors, 3));
      parts.push(part.translate(x, y, z));
    });
    geometry = mergeGeometries(parts);
    cache.set(key, geometry);
  }
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

export function tile(light: boolean, variant: number) {
  const rand = generator(287 + variant);
  return model((light ? "honey" : "jade") + variant, (add) => {
    // A narrow metal rim sits between the stone and the playing surface.
    add(
      new RoundedBoxGeometry(0.99, 0.26, 0.99, 1, 0.06),
      light ? "#9b6345" : "#235453",
      0,
      -0.255,
      0,
    );
    add(new BoxGeometry(0.955, 0.05, 0.955), "#f3b656", 0, -0.174, 0);
    add(
      new RoundedBoxGeometry(0.99, 0.155, 0.99, 1, 0.038),
      light ? "#efdaaa" : "#569d89",
      0,
      -0.0775,
      0,
    );
    // Faceted overhangs and a second, colder stratum below the sunlit edge.
    const basalt = new DodecahedronGeometry(0.62)
      .rotateY(rand() * 2)
      .scale(0.89, 0.99 + rand() * 0.3, 0.89);
    // Keep even the tallest shard below the stone lid.
    add(
      new CylinderGeometry(0.678, 0.497, 0.57, 4).rotateY(Math.PI / 4),
      "#504765",
      0,
      -0.598,
      0,
    );
    add(basalt, ["#524567", "#4d5772", "#3f4864"][variant % 3], 0, -0.99, 0);
    for (let i = 0; i < 3; i++) {
      const depth = 0.35 + rand() * 0.7;
      add(
        new CylinderGeometry(0.245, 0.045, depth, 5).rotateZ(
          rand() * 0.18 - 0.09,
        ),
        i === 1 ? "#456078" : "#313850",
        i * 0.27 - 0.27,
        -0.67 - depth * 0.5,
        rand() * 0.42 - 0.21,
      );
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        add(
          new BoxGeometry(0.055, 0.006, 0.055).rotateY(Math.PI / 4),
          light ? "#bc9657" : "#94c89f",
          x * 0.386,
          0.002,
          z * 0.386,
        );
      }
  });
}

export function figurine(piece: Piece) {
  const mesh = model(piece, (add) => {
    const white = side(piece) === "white",
      type = kind(piece);
    const body = white ? "#fff6e0" : "#493057",
      trim = white ? "#225798" : "#be3046";
    const gold = white ? "#ffb737" : "#e3874a";
    const shade = white ? "#123055" : "#281937";
    const disk = (
      top: number,
      bottom: number,
      height: number,
      y: number,
      color: string,
    ) => add(new CylinderGeometry(top, bottom, height, 20), color, 0, y, 0);
    const ball = (
      x: number,
      y: number,
      z: number,
      r: number,
      c: string,
      sx = 1,
      sy = 1,
      sz = 1,
    ) => add(new SphereGeometry(r, 14, 9).scale(sx, sy, sz), c, x, y, z);
    const band = (radius: number, y: number, c: string, width = 0.018) =>
      add(
        new TorusGeometry(radius, width, 5, 20).rotateX(Math.PI / 2),
        c,
        0,
        y,
        0,
      );
    // Stepped plinth, gold piping, tunic and shoulder cape.
    disk(0.35, 0.335, 0.06, 0.039, shade);
    disk(0.33, 0.35, 0.1, 0.106, trim);
    band(0.339, 0.127, gold);
    disk(0.26, 0.33, 0.067, 0.178, body);
    if (!white) band(0.25, 0.209, gold);
    const pawn = type === "p",
      royal = type === "k" || type === "q";
    const neck = pawn ? 0.421 : royal ? 0.68 : 0.55;
    disk(0.16, 0.24, neck - 0.19, (neck + 0.19) / 2, body);
    disk(0.18, 0.245, 0.126, neck - 0.052, trim);
    band(0.228, neck - 0.104, gold, 0.022);
    add(new IcosahedronGeometry(0.052), gold, 0, neck - 0.045, 0.216);
    if (!pawn) {
      for (const sign of [-1, 1]) {
        ball(sign * 0.196, neck - 0.11, 0, 0.09, body, 1, 1.48, 1);
        ball(sign * 0.205, neck - 0.049, 0.02, 0.091, trim, 1.18, 0.85, 1.1);
      }
    }
    if (type === "n") {
      // A sculpted horse head with ears, muzzle, bridle and swept crest.
      ball(-0.057, neck + 0.147, 0, 0.225, body, 1, 1.43, 0.87);
      ball(0.051, neck + 0.31, 0, 0.224, body, 1.05, 0.93, 0.88);
      ball(0.218, neck + 0.206, 0, 0.153, body, 1.13, 0.85, 0.93);
      for (const sign of [-1, 1]) {
        add(
          new CylinderGeometry(0, 0.075, 0.195, 6).rotateZ(0.15),
          body,
          -0.015,
          neck + 0.504,
          sign * 0.1,
        );
        ball(0.102, neck + 0.343, sign * 0.181, 0.036, shade);
        ball(0.286, neck + 0.223, sign * 0.117, 0.018, shade);
        add(
          new BoxGeometry(0.03, 0.294, 0.03).rotateZ(-0.46),
          gold,
          0.155,
          neck + 0.21,
          sign * 0.15,
        );
      }
      for (let i = 0; i < 5; i++)
        add(
          new IcosahedronGeometry(0.118).scale(1.05, 1.2, 0.89),
          trim,
          -0.115 - i * 0.037,
          neck + 0.462 - i * 0.09,
          0,
        );
      return;
    }
    // Tip the face upward so the eyes stay visible from the player camera.
    ball(0, neck + 0.147, 0, 0.251, body);
    ball(0, neck + 0.164, 0.119, 0.198, shade, 1.04, 0.81, 0.74);
    for (const sign of [-1, 1]) {
      ball(
        sign * 0.079,
        neck + 0.206,
        0.252,
        0.029,
        white ? "#a9efff" : "#ffcc77",
        0.8,
        1.57,
        1,
      );
    }
    const top = neck + 0.299;
    if (pawn) {
      ball(0, top + 0.014, 0, 0.254, body, 1, 0.61, 1);
      band(0.242, top - 0.017, gold, 0.022);
      disk(0.083, 0.108, 0.065, top + 0.148, trim);
      ball(0, top + 0.199, 0, 0.067, trim);
    } else if (type === "r") {
      disk(0.3, 0.238, 0.154, top + 0.023, body);
      band(0.257, top, gold);
      disk(0.24, 0.24, 0.015, top + 0.105, shade);
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        add(
          new BoxGeometry(0.162, 0.154, 0.123).rotateY(angle),
          body,
          Math.sin(angle) * 0.235,
          top + 0.166,
          Math.cos(angle) * 0.235,
        );
      }
    } else if (type === "b") {
      disk(0.049, 0.253, 0.36, top + 0.11, body);
      band(0.24, top - 0.043, gold);
      add(
        new BoxGeometry(0.046, 0.28, 0.085).rotateZ(-0.46).rotateX(-0.5),
        trim,
        0.04,
        top + 0.115,
        0.142,
      );
      ball(0, top + 0.314, 0, 0.066, gold);
    } else if (type === "k") {
      disk(0.285, 0.218, 0.146, top + 0.013, gold);
      band(0.224, top - 0.049, trim, 0.03);
      for (const n of [-1, 0, 1]) {
        add(
          new CylinderGeometry(
            0.038,
            0.111,
            n === 0 ? 0.285 : 0.205,
            5,
          ).rotateZ(-n * 0.37),
          gold,
          n * 0.19,
          top + 0.166,
          0,
        );
        ball(n * 0.231, top + (n === 0 ? 0.316 : 0.269), 0, 0.052, gold);
      }
      add(
        new IcosahedronGeometry(0.087).scale(1, 1.3, 0.67),
        trim,
        0,
        top + 0.073,
        0.267,
      );
    } else {
      ball(0, top + 0.05, 0, 0.195, trim, 1, 1.2, 1);
      band(0.216, top, gold, 0.035);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        add(
          new CylinderGeometry(0.008, 0.082, 0.197, 5),
          gold,
          Math.cos(a) * 0.202,
          top + 0.097,
          Math.sin(a) * 0.202,
        );
      }
      add(new IcosahedronGeometry(0.093), gold, 0, top + 0.309, 0);
    }
  });
  mesh.castShadow = true;
  return mesh;
}
