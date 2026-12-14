import type { Mat4, Vec4 } from "./vectors";

/** The six coordinate planes of R⁴. */
export type Plane4 = "XY" | "XZ" | "XW" | "YZ" | "YW" | "ZW";
export const PLANES: readonly Plane4[] = ["XY", "XZ", "XW", "YZ", "YW", "ZW"];

const AXES: Record<Plane4, [number, number]> = {
  XY: [0, 1],
  XZ: [0, 2],
  XW: [0, 3],
  YZ: [1, 2],
  YW: [1, 3],
  ZW: [2, 3],
};

export const planeAxes = (plane: Plane4): [number, number] => AXES[plane];

/**
 * Simple rotation by θ (radians) in one plane of R⁴.
 * Convention (same as HdGen.Geometry and figures.py rot()): R[i][i] = R[j][j] = cos θ, R[i][j] = −sin θ, R[j][i] = sin θ; p′ = R·p.
 */
export function rotate4(plane: Plane4, theta: number): Mat4 {
  const [i, j] = AXES[plane];
  const m: Mat4 = [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ];
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  m[i][i] = c;
  m[j][j] = c;
  m[i][j] = -s;
  m[j][i] = s;
  return m;
}

/** p′ = M·p (same summation order as the C# kernel, so results agree bit for bit in practice). */
export function applyMat4(m: Mat4, p: Vec4): Vec4 {
  const r: Vec4 = [0, 0, 0, 0];
  for (let row = 0; row < 4; row++) {
    r[row] = m[row][0] * p[0] + m[row][1] * p[1] + m[row][2] * p[2] + m[row][3] * p[3];
  }
  return r;
}

export const rotatePoint = (p: Vec4, plane: Plane4, theta: number): Vec4 => applyMat4(rotate4(plane, theta), p);

/** Largest entry of |RᵀR − I|. */
export function orthogonalityError(m: Mat4): number {
  let worst = 0;
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      let dot = 0;
      for (let k = 0; k < 4; k++) dot += m[k][a] * m[k][b];
      worst = Math.max(worst, Math.abs(dot - (a === b ? 1 : 0)));
    }
  }
  return worst;
}
