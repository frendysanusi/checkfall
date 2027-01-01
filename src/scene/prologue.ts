import type { PerspectiveCamera } from "three";
export const duration = 8.6;
export function chapter(t: number) {
  return t < 2.25 ? 0 : t < 5.25 ? 1 : t < duration ? 2 : -1;
}
function ease(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}
// The camera and the corner use the same clock. The second cut holds the
// pawn in focus until its helmet clears the edge, then picks up the king.
export function direct(camera: PerspectiveCamera, t: number, orbit: number) {
  const shot = chapter(t);
  const a = -0.44 + orbit,
    x = Math.sin(a) * 8.5,
    z = Math.cos(a) * 8.5;
  if (shot === 0) {
    const u = ease(t / 2.25);
    camera.position.set(-7.1 + 3.4 * u, 3.1 + 1.5 * u, 7.8 - 0.2 * u);
    camera.lookAt(0, 0.5, 0);
  } else if (shot === 1) {
    const approach = ease((t - 2.25) / 1.74);
    const follow = ease((t - 4.16) / 1.09);
    const shake =
      Math.sin(t * 51) * 0.032 * Math.sin(Math.PI * ease((t - 3.35) / 1.1));
    camera.position.set(
      -4.55 + approach * 0.88,
      1.65 - 0.54 * approach - follow,
      4.66 - 0.65 * approach,
    );
    camera.lookAt(-2 + shake, 0.36 + shake - 1.68 * follow, 2);
  } else {
    const u = ease((t - 6.34) / (duration - 6.34));
    camera.position.set(
      -1.34 + (x + 1.34) * u,
      1.52 + 2.86 * u,
      3.38 + (z - 3.38) * u,
    );
    camera.lookAt(0, 0.93 - 0.71 * u, 1 - u);
  }
}
