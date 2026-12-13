import type { Vec2 } from "./vectors";

/** Area of a union of discs on a regular raster: same algorithm as HdGen.Geometry.Coverage. */
export function unionArea(centres: readonly Vec2[], radii: readonly number[], cell: number): number {
  if (centres.length === 0) return 0;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < centres.length; i++) {
    x0 = Math.min(x0, centres[i][0] - radii[i]);
    y0 = Math.min(y0, centres[i][1] - radii[i]);
    x1 = Math.max(x1, centres[i][0] + radii[i]);
    y1 = Math.max(y1, centres[i][1] + radii[i]);
  }
  const nx = Math.ceil((x1 - x0) / cell) + 1;
  const ny = Math.ceil((y1 - y0) / cell) + 1;
  const grid = new Uint8Array(nx * ny);
  let count = 0;
  for (let i = 0; i < centres.length; i++) {
    const [cx, cy] = centres[i];
    const r = radii[i];
    const r2 = r * r;
    const ia = Math.max(0, Math.floor((cx - r - x0) / cell));
    const ib = Math.min(nx - 1, Math.ceil((cx + r - x0) / cell));
    const ja = Math.max(0, Math.floor((cy - r - y0) / cell));
    const jb = Math.min(ny - 1, Math.ceil((cy + r - y0) / cell));
    for (let jy = ja; jy <= jb; jy++) {
      const dy = y0 + (jy + 0.5) * cell - cy;
      for (let ix = ia; ix <= ib; ix++) {
        const dx = x0 + (ix + 0.5) * cell - cx;
        if (dx * dx + dy * dy <= r2) {
          const idx = jy * nx + ix;
          if (grid[idx] === 0) {
            grid[idx] = 1;
            count++;
          }
        }
      }
    }
  }
  return count * cell * cell;
}
