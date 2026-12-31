// Match Three's projected ground plane to a CSS grid tilted away from
// the viewer. Both use the same focal length in CSS pixels.
export function projection(width: number, height: number, edge: number) {
  const span = 8 - 2 * edge;
  const narrow = width < 600;
  const elevation = ((narrow ? 43 : 38) * Math.PI) / 180;
  const distance = (narrow ? 21 : 16) * Math.max(0.63, span / 8);
  const half = span / 2;
  const sin = Math.sin(elevation),
    cos = Math.cos(elevation);
  const near = 1 - (half * cos) / distance;
  // Reserve room for the front cliff and the crowns at the back.
  const bottom = (half * sin + 1.68 * cos) / (near + (1.68 * sin) / distance);
  const top =
    (half * sin + 1.4 * cos) / (1 + (half * cos - 1.4 * sin) / distance);
  const scale = Math.min(
    ((width - 6) * near) / (span + edge * 0.33 + 0.08),
    height / (top + bottom + 0.22),
  );
  const offset = ((bottom - top) * scale) / 2;
  const focal = scale * distance;
  return {
    span,
    distance,
    elevation,
    scale,
    offset,
    focal,
    near,
    fov: (360 * Math.atan(height / (2 * focal))) / Math.PI,
  };
}
