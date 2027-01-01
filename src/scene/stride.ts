import { Group, Mesh, SphereGeometry, CylinderGeometry, Vector3 } from "three";
import { smooth, motionFrame, type Presentation } from "../app/presentation";
import { kind, side, type Piece } from "../game/state";
import { figurine, model } from "./models";

const up = new Vector3(0, 1, 0);
const sphere = new SphereGeometry(1, 10, 7);
const bone = new CylinderGeometry(1, 1, 1, 8);
// Reuse the vertex-color shader already compiled for the scenery. A new
// material variant here can stall the very first stride on software WebGL.
function part(group: Group, color: string, round = true) {
  const mesh = model((round ? "joint" : "limb") + color, (add) =>
    add(round ? sphere : bone, color, 0, 0, 0),
  );
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}
function link(mesh: Mesh, a: Vector3, b: Vector3, r: number) {
  const delta = new Vector3().subVectors(b, a);
  mesh.position.lerpVectors(a, b, 0.5);
  mesh.scale.set(r, delta.length() + 0.018, r);
  mesh.quaternion.setFromUnitVectors(up, delta.normalize());
}

// Alternate planted feet. The support foot's world position stays fixed as
// the pelvis passes over it. Each swinging foot lands halfway into the next step.
export function footstep(progress: number, count: number, side: number) {
  const step = Math.min(count - 1, Math.floor(progress * count));
  const swing = (step % 2 === 0 ? 1 : -1) === side;
  const u = progress * count - step;
  const start = Math.max(0, step - 0.5),
    end = Math.min(count, step + 1.5);
  const center = swing ? start + (end - start) * smooth(u) : step + 0.5;
  const fade =
    smooth(progress * count * 2) * smooth((1 - progress) * count * 2);
  return {
    offset: ((center - progress * count) * fade) / count,
    height: swing ? 0.15 * Math.sin(Math.PI * u) : 0,
  };
}

export function runner(piece: Piece) {
  const group = new Group(),
    rig = new Group();
  const base = figurine(piece, false, false, "base");
  const torso = figurine(piece, false, false, "body");
  const white = side(piece) === "white",
    horse = kind(piece) === "n";
  const coat = white ? "#fff2ce" : "#6c385c",
    trim = white ? "#184787" : "#ad2a41",
    boot = white ? "#10284a" : "#371c35";
  const gold = white ? "#ffc847" : "#ff9642";
  group.add(base, rig);
  rig.add(torso);
  const limbs = [-1, 1].map((sign) => ({
    sign,
    thigh: part(rig, trim, false),
    shin: part(rig, boot, false),
    knee: part(rig, gold),
    shoe: part(rig, boot),
    sleeve: part(rig, coat, false),
    elbow: part(rig, trim),
    arm: part(rig, trim, false),
    hand: part(rig, gold),
  }));
  return {
    group,
    pose: (s: Presentation, frame: ReturnType<typeof motionFrame>) => {
      const { stand, travel, u, lift } = frame;
      const { distance, dx, dz, steps } = s;
      const phase = travel * steps * Math.PI;
      const stride = Math.sin(phase);
      const facing = Math.atan2(dx, dz);
      const jump = horse ? 1.28 * lift : 0;
      const bounce = horse ? 0 : 0.052 * Math.abs(stride);
      const settle = Math.sin(Math.PI * Math.max(0, (u - 0.82) / 0.18)) * 0.045;
      const height = 0.25 * stand + bounce - settle;
      const hip = 0.16 + height;
      base.visible = stand < 0.999;
      base.scale.set(0.94, 0.8 * (1 - stand), 0.94);
      rig.position.y = jump;
      rig.rotation.y = (horse ? facing - Math.PI / 2 : facing) * stand;
      torso.scale.set(0.94, 0.8, 0.94);
      torso.position.set(0.027 * stride, height, 0);
      torso.rotation.set(
        horse ? 0 : stand * (kind(piece) === "r" ? 0.2 : 0.115),
        0,
        horse ? 0.27 * (1 - 2 * travel) * stand : 0.046 * stride,
      );
      for (const {
        sign,
        thigh,
        shin,
        knee,
        shoe,
        sleeve,
        elbow,
        arm,
        hand,
      } of limbs) {
        const foot = footstep(travel, steps, sign);
        const reach = horse ? sign * lift * 0.16 : distance * foot.offset;
        const x = sign * 0.108;
        const a = new Vector3(x, hip, 0),
          b = new Vector3(x, 0.055 + foot.height, reach);
        const mid = a.clone().lerp(b, 0.5);
        // Solve a two-link knee in the plane of travel.
        const bend = Math.sqrt(
          Math.max(0, 0.231 ** 2 - a.distanceToSquared(b) * 0.25),
        );
        mid.addScaledVector(
          new Vector3(0, b.z - a.z, a.y - b.y).normalize(),
          bend * stand,
        );
        const radius = 0.059 * stand;
        link(thigh, a, mid, radius);
        link(shin, mid, b, radius * 0.88);
        knee.position.copy(mid);
        knee.scale.setScalar(0.068 * stand);
        shoe.position.copy(b);
        shoe.position.z += 0.025;
        shoe.scale.set(0.078, 0.067, 0.121).multiplyScalar(stand);
        const swing = sign * Math.cos(phase) * stand;
        const shoulderY =
          hip +
          (kind(piece) === "p"
            ? 0.105
            : kind(piece) === "k" || kind(piece) === "q"
              ? 0.31
              : 0.21);
        const shoulder = new Vector3(sign * 0.163, shoulderY, 0.012);
        const joint = new Vector3(
          sign * 0.257,
          shoulderY - 0.094,
          -0.043 + 0.119 * swing,
        );
        const fist = new Vector3(
          sign * 0.269,
          shoulderY - 0.119 + 0.065 * swing,
          0.077 + 0.174 * swing,
        );
        const scale = kind(piece) === "p" ? stand : 1;
        link(sleeve, shoulder, joint, 0.069 * scale);
        link(arm, joint, fist, 0.056 * scale);
        elbow.position.copy(joint);
        elbow.scale.setScalar(0.074 * scale);
        hand.position.copy(fist);
        hand.scale.setScalar(0.079 * scale);
      }
    },
  };
}
