import { motionFrame, type Presentation } from "../app/presentation";
import { attacks } from "../game/moves";
import {
  DataTexture,
  IcosahedronGeometry,
  MeshStandardMaterial,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Mesh,
  Object3D,
} from "three";
import { file, rank, squares, intact, type Position } from "../game/state";
import { tile, figurine } from "./models";

function contact() {
  const data = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++) {
    const r = Math.hypot((i % 32) - 15.5, Math.floor(i / 32) - 15.5) / 16;
    data.set(
      [24, 15, 47, 155 * Math.max(0, Math.min(1, (1 - r) * 3.2))],
      4 * i,
    );
  }
  const texture = new DataTexture(data, 32, 32);
  texture.needsUpdate = true;
  return new Mesh(
    new PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
}

// Group by the shared geometry. Refill transforms from the authoritative
// position on each decision so holes never keep an old piece or shadow.
export function court() {
  const group = new Group();
  const batches = new Map<string, InstancedMesh>();
  const stamp = new Object3D();
  const shadow = contact();
  const chip = new Mesh(
    new IcosahedronGeometry(0.08),
    new MeshStandardMaterial({ color: 0xffce87, flatShading: true }),
  );
  let last: Position | undefined;
  const threatened = new Set<number>();
  function place(
    key: string,
    source: () => Mesh,
    x: number,
    y: number,
    z: number,
    piece = false,
    lean = 0,
    pitch = 0,
    size = 1,
  ) {
    let batch = batches.get(key);
    if (!batch) {
      const prototype = source();
      batch = new InstancedMesh(
        prototype.geometry,
        prototype.material,
        key === "chips" ? 256 : 64,
      );
      batch.receiveShadow = prototype.receiveShadow;
      batch.castShadow = prototype.castShadow;
      batch.frustumCulled = false;
      batch.count = 0;
      group.add(batch);
      batches.set(key, batch);
    }
    stamp.position.set(x, y, z);
    if (piece) stamp.scale.set(0.94, 0.8, 0.94);
    else stamp.scale.setScalar(1);
    stamp.scale.multiplyScalar(size);
    stamp.rotation.set(pitch, 0, lean);
    stamp.updateMatrix();
    batch.setMatrixAt(batch.count++, stamp.matrix);
  }
  return {
    group,
    show: (
      position: Position,
      sequence?: Presentation,
      ms = 0,
      idle = 0,
      debris = 4,
    ) => {
      if (last !== position) {
        last = position;
        threatened.clear();
        for (const who of ["white", "black"] as const) {
          const king = position.board.indexOf(who === "white" ? "K" : "k");
          if (
            king >= 0 &&
            attacks(position, who === "white" ? "black" : "white").has(king)
          )
            threatened.add(king);
        }
      }
      const frame = sequence && motionFrame(sequence, ms);
      const action = sequence?.action;
      const flight = frame && frame.travel < 1;
      const terrain = sequence?.before ?? position;
      group.position.set(
        frame?.shake ?? 0,
        frame ? frame.quake * Math.sin(ms * 0.127) * 0.036 : 0,
        0,
      );

      for (const batch of batches.values()) batch.count = 0;
      const randomOffset = position.schedule.seed % 7;
      for (const i of squares) {
        if (!intact(terrain, i)) continue;
        const x = file(i) - 3.5,
          z = 3.5 - rank(i);
        const light = (file(i) + rank(i)) % 2 === 1;
        const variant = (i + randomOffset) % 7;
        const falling = frame && sequence?.falling.has(i) ? frame : null;
        const dir = x < 0 ? -1 : 1;
        const dx = falling ? dir * (falling.shake + falling.drop * 0.5) : 0;
        const y = falling?.y ?? 0;
        const tilt = falling
          ? dir * (falling.shake * 2 + falling.drop * 1.8)
          : 0;
        place(
          "tile" + Number(light) + variant,
          () => tile(light, variant),
          x + dx,
          y,
          z,
          false,
          tilt,
          tilt * 0.55,
        );
        if (falling && falling.f > 0.1) {
          for (let j = 0; j < debris; j++) {
            const t = falling.f - 0.1;
            const angle = i * 2.31 + j * 1.57;
            const r = 0.43 + t * (1.1 + j * 0.25);
            place(
              "chips",
              () => chip,
              x + Math.cos(angle) * r,
              t * (2 + j * 0.84) - 17 * t * t,
              z + Math.sin(angle) * r,
              false,
              t * 11,
              t * 14,
              0.62 + j * 0.21,
            );
          }
        }
        const piece = flight
          ? terrain.board[i]
          : falling
            ? sequence!.falling.get(i)
            : position.board[i];
        if (!piece) continue;
        let px = x + dx,
          py = y,
          pz = z,
          lean = tilt,
          pitch = tilt * 0.55,
          size = 1;
        if (flight && action && i === action.move.from) {
          const vx = file(action.move.to) - file(i),
            vz = rank(i) - rank(action.move.to);
          const type = piece.toLowerCase();
          const arc =
            type === "n"
              ? 1.48
              : type === "p"
                ? 0.39
                : type === "b"
                  ? 0.22
                  : type === "q"
                    ? 0.16
                    : 0.06;
          px += vx * frame.travel;
          pz += vz * frame.travel;
          py = arc * frame.lift;
          const angle =
            (frame.lift * (type === "r" ? 0.32 : type === "n" ? 0.42 : 0.17)) /
            Math.hypot(vx, vz);
          lean = -vx * angle;
          pitch = vz * angle;
        } else if (flight && action && i === action.move.to) {
          const force = Math.max(0, (frame.travel - 0.56) / 0.44);
          size = 1 - force;
          py = force * 0.64;
          lean = force * 2.2;
        } else if (falling) {
          const t = falling.separation;
          py += t * (5 + t);
          px += dir * t * 1.24;
          pz += t * 0.95;
          lean -= dir * 6 * t;
          pitch += 4 * t;
        } else if (idle) {
          const pulse = Math.max(0, Math.sin(idle * 1.85 + i * 1.75)) ** 8;
          lean = threatened.has(i) ? Math.sin(idle * 12) * 0.09 : pulse * 0.026;
          pitch = threatened.has(i) ? 0.18 : pulse * 0.019;
        }
        place(
          piece,
          () => figurine(piece),
          px,
          py,
          pz + 0.133,
          true,
          lean,
          pitch,
          size,
        );
        if (!falling || falling.drop < 0.02)
          place(
            "shadow",
            () => shadow,
            px,
            0.009,
            pz + 0.032,
            false,
            0,
            0,
            size / (1 + Math.max(0, py)),
          );
      }
      for (const batch of batches.values()) {
        batch.visible = batch.count > 0;
        batch.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
