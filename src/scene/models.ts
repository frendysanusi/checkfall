import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kind, side, type Piece } from "../game/state";

const material = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.78,
  flatShading: true,
});
const cache = new Map<string, BufferGeometry>();
function model(
  key: string,
  build: (
    add: (
      shape: BufferGeometry,
      color: string,
      x: number,
      y: number,
      z: number,
    ) => void,
  ) => void,
) {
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
  return new Mesh(geometry, material);
}

export function tile(light: boolean) {
  return model(light ? "honey" : "jade", (add) => {
    add(
      new BoxGeometry(0.99, 0.46, 0.99),
      light ? "#ba7951" : "#265a55",
      0,
      -0.27,
      0,
    );
    add(
      new BoxGeometry(0.982, 0.075, 0.982),
      light ? "#ffdc96" : "#7dbc85",
      0,
      -0.09,
      0,
    );
    add(
      new BoxGeometry(0.97, 0.065, 0.97),
      light ? "#f8d598" : "#529881",
      0,
      -0.0325,
      0,
    );
    add(
      new CylinderGeometry(0.69, 0.27, 1.1, 4).rotateY(Math.PI / 4),
      "#354565",
      0,
      -1.04,
      0,
    );
  });
}

export function figurine(piece: Piece) {
  return model(piece, (add) => {
    const white = side(piece) === "white",
      type = kind(piece);
    const body = white ? "#fff3d9" : "#48335b",
      trim = white ? "#214b87" : "#e05d49";
    const brass = white ? "#efaa36" : "#ff9862";
    const disk = (
      top: number,
      bottom: number,
      height: number,
      y: number,
      color: string,
    ) => add(new CylinderGeometry(top, bottom, height, 16), color, 0, y, 0);
    const ball = (x: number, y: number, z: number, r: number, c: string) =>
      add(new SphereGeometry(r, 12, 8), c, x, y, z);
    disk(0.36, 0.38, 0.035, 0.02, "#304157");
    disk(0.32, 0.345, 0.08, 0.075, trim);
    disk(0.26, 0.32, 0.076, 0.15, body);
    if (!white) disk(0.26, 0.27, 0.03, 0.195, trim);
    const h = type === "p" ? 0.39 : type === "k" ? 0.65 : 0.53;
    disk(0.145, 0.24, h - 0.14, (h + 0.14) / 2, body);
    disk(0.23, 0.19, 0.06, h - 0.075, trim);
    ball(0, h + 0.055, 0, 0.24, body);
    for (const sign of [-1, 1])
      ball(sign * 0.093, h + 0.12, 0.2, 0.035, white ? "#172947" : "#fff1c0");
    const top = h + 0.2;
    if (type === "p") {
      disk(0.19, 0.24, 0.075, top, body);
      ball(0, top + 0.1, 0, 0.068, trim);
    } else if (type === "r") {
      disk(0.286, 0.23, 0.125, top, body);
      disk(0.235, 0.235, 0.02, top + 0.07, trim);
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        add(
          new BoxGeometry(0.15, 0.15, 0.12).rotateY(angle),
          body,
          Math.sin(angle) * 0.235,
          top + 0.11,
          Math.cos(angle) * 0.235,
        );
      }
    } else if (type === "n") {
      add(
        new BoxGeometry(0.35, 0.38, 0.26).rotateZ(-0.25),
        body,
        -0.04,
        top,
        0,
      );
      add(
        new BoxGeometry(0.36, 0.19, 0.28).rotateZ(-0.22),
        body,
        0.107,
        top + 0.04,
        0.09,
      );
      for (let i = 0; i < 4; i++)
        ball(-0.2 + i * 0.018, top + 0.2 - i * 0.09, -0.02, 0.095, trim);
      ball(0.045, top + 0.116, 0.151, 0.04, white ? "#172947" : "#fff1c0");
      add(new CylinderGeometry(0, 0.1, 0.24, 4), body, -0.06, top + 0.24, 0);
    } else if (type === "b") {
      disk(0.04, 0.235, 0.32, top + 0.09, body);
      add(
        new BoxGeometry(0.055, 0.25, 0.08).rotateZ(-0.55),
        trim,
        0.04,
        top + 0.13,
        0.11,
      );
      ball(0, top + 0.245, 0, 0.065, brass);
    } else {
      const king = type === "k";
      disk(0.27, 0.21, 0.11, top, brass);
      if (king) {
        for (const n of [-1, 0, 1]) {
          add(
            new CylinderGeometry(0.05, 0.105, n === 0 ? 0.32 : 0.22, 4).rotateZ(
              -n * 0.28,
            ),
            brass,
            n * 0.19,
            top + 0.12,
            0,
          );
          ball(n * 0.206, top + (n === 0 ? 0.3 : 0.23), 0, 0.06, brass);
        }
        ball(0, top + 0.15, 0.082, 0.073, trim);
      } else {
        add(
          new TorusGeometry(0.22, 0.039, 6, 14).rotateX(Math.PI / 2),
          brass,
          0,
          top + 0.072,
          0,
        );
        for (let i = 0; i < 5; i++)
          ball(
            0.18 * Math.cos(i * 1.257),
            top + 0.12,
            0.18 * Math.sin(i * 1.257),
            0.061,
            brass,
          );
        ball(0, top + 0.18, 0, 0.12, trim);
      }
    }
  });
}
