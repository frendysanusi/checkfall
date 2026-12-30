import {
  DataTexture,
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
  function place(
    key: string,
    source: () => Mesh,
    x: number,
    y: number,
    z: number,
    piece = false,
  ) {
    let batch = batches.get(key);
    if (!batch) {
      const prototype = source();
      batch = new InstancedMesh(prototype.geometry, prototype.material, 64);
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
    stamp.updateMatrix();
    batch.setMatrixAt(batch.count++, stamp.matrix);
  }
  return {
    group,
    show: (position: Position) => {
      for (const batch of batches.values()) batch.count = 0;
      const randomOffset = position.schedule.seed % 7;
      for (const i of squares) {
        if (!intact(position, i)) continue;
        const x = file(i) - 3.5,
          z = 3.5 - rank(i),
          light = (file(i) + rank(i)) % 2 === 1;
        const variant = (i + randomOffset) % 7;
        place(
          "tile" + Number(light) + variant,
          () => tile(light, variant),
          x,
          0,
          z,
        );
        const piece = position.board[i];
        if (piece) {
          place(piece, () => figurine(piece), x, 0, z + 0.133, true);
          place("shadow", () => shadow, x, 0.009, z + 0.032);
        }
      }
      for (const batch of batches.values()) {
        batch.visible = batch.count > 0;
        batch.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
