import { unionArea } from "./coverage";
import { perspectiveFactor, project4to3, type ProjectionMode } from "./project";
import { applyMat4, orthogonalityError, rotate4 } from "./rotate4";
import { deg2rad, type Vec2, type Vec3, type Vec4 } from "./vectors";

/**
 * Julia-151 4D model (framework v2.0, Appendix A, Case 01, Step 3; figures F04 and F31).
 * Port of _julia151_points() in v2.0/build/figures.py, mirrored by HdGen.Geometry.Julia151 (C#).
 * A parametric approximation, not a survey-accurate digitization. Resemblance is not evidence of origin.
 */
export interface Julia151Params {
  yzDeg: number;
  xzDeg: number;
  xwDeg: number;
  /** Scale of z (1 = 100 %). */
  spatialDepth: number;
  /** Scale of the hidden coordinate w (1 = 100 %). */
  hyperspatialDepth: number;
  projection: ProjectionMode;
  projectionDistance: number;
}

export const JULIA151_DEFAULTS: Readonly<Julia151Params> = Object.freeze({
  yzDeg: 19,
  xzDeg: 12,
  xwDeg: 0,
  spatialDepth: 1,
  hyperspatialDepth: 1,
  projection: "orthographic",
  projectionDistance: 3,
});

export interface Julia151Metrics {
  elementCount: number;
  sumDiscArea: number;
  sumBallVolume: number;
  sumBallHypervolume: number;
  projectedUnionArea: number;
  hiddenShare: number;
  xwVisibleShiftRms: number;
  zMin: number;
  zMax: number;
  wMin: number;
  wMax: number;
  orthogonalityError: number;
}

export interface Julia151Result {
  points4: Vec4[];
  points3: Vec3[];
  radii3: number[];
  sequence: number[];
  metrics: Julia151Metrics;
}

export const JULIA151_SEQUENCE_LENGTH = 30;
export const JULIA151_SEQUENCE_COUNT = 5;
export const JULIA151_COVERAGE_CELL = 0.005;

const OFFSETS = [0.16, -0.16, 0.3, -0.3];
const PHASE_SHIFTS = [0.1, -0.12, 0.22, -0.25];

export interface Julia151Base {
  points: Vec4[];
  radii: number[];
  /** 0 = central ball, 1 = main spiral, 2–5 = the four companion spirals. */
  sequence: number[];
}

let cachedBase: Julia151Base | null = null;

export function julia151Base(): Julia151Base {
  if (cachedBase) return cachedBase;
  const points: Vec4[] = [[0, 0, 0, 0]];
  const radii = [0.05];
  const sequence = [0];
  for (let j = 0; j < JULIA151_SEQUENCE_COUNT; j++) {
    for (let i = 0; i < JULIA151_SEQUENCE_LENGTH; i++) {
      const s = i / (JULIA151_SEQUENCE_LENGTH - 1);
      let th = 0.15 * Math.PI + 2.2 * Math.PI * Math.pow(1 - s, 1.15);
      let r: number;
      let rr: number;
      if (j === 0) {
        r = 0.12 + 0.95 * (1 - s);
        const g = (s - 0.45) / 0.28;
        rr = 0.035 + 0.11 * Math.exp(-(g * g));
      } else {
        r = 0.12 + (0.95 + OFFSETS[j - 1]) * (1 - s);
        th += PHASE_SHIFTS[j - 1];
        rr = 0.016 + 0.006 * (1 - s);
      }
      const k = 2.0;
      points.push([r * Math.cos(th), r * Math.sin(th), 0.35 * (1 - s) * Math.cos(k * th + j), 0.35 * Math.sin(k * th + 0.7 * j)]);
      radii.push(rr);
      sequence.push(j + 1);
    }
  }
  cachedBase = { points, radii, sequence };
  return cachedBase;
}

/** Scale z and w, then rotate XW, YZ, XZ in that order (as in figure F31). */
export function julia151Transform(points: readonly Vec4[], p: Julia151Params): { points: Vec4[]; orthogonalityError: number } {
  const mXw = rotate4("XW", deg2rad(p.xwDeg));
  const mYz = rotate4("YZ", deg2rad(p.yzDeg));
  const mXz = rotate4("XZ", deg2rad(p.xzDeg));
  const err = Math.max(orthogonalityError(mXw), Math.max(orthogonalityError(mYz), orthogonalityError(mXz)));
  const out = points.map((q0) => {
    let q: Vec4 = [q0[0], q0[1], q0[2] * p.spatialDepth, q0[3] * p.hyperspatialDepth];
    q = applyMat4(mXw, q);
    q = applyMat4(mYz, q);
    q = applyMat4(mXz, q);
    return q;
  });
  return { points: out, orthogonalityError: err };
}

export function julia151(params: Partial<Julia151Params> = {}): Julia151Result {
  const p: Julia151Params = { ...JULIA151_DEFAULTS, ...params };
  const base = julia151Base();
  const { points: points4, orthogonalityError: err } = julia151Transform(base.points, p);
  const opts = { mode: p.projection, distance: p.projectionDistance };
  const points3 = points4.map((q) => project4to3(q, opts));
  const radii3 = points4.map((q, i) =>
    p.projection === "perspective" ? base.radii[i] * perspectiveFactor(q[3], p.projectionDistance) : base.radii[i],
  );

  const ref4 = julia151Transform(base.points, { ...p, xwDeg: 0 }).points;
  let shift2 = 0, w2 = 0, n2 = 0;
  let zMin = Infinity, zMax = -Infinity, wMin = Infinity, wMax = -Infinity;
  let area = 0, vol = 0, hyp = 0;
  for (let i = 0; i < points4.length; i++) {
    const a = project4to3(points4[i], opts);
    const b = project4to3(ref4[i], opts);
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    shift2 += dx * dx + dy * dy;
    const q = points4[i];
    w2 += q[3] * q[3];
    n2 += q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3];
    zMin = Math.min(zMin, q[2]);
    zMax = Math.max(zMax, q[2]);
    wMin = Math.min(wMin, q[3]);
    wMax = Math.max(wMax, q[3]);
    const r = base.radii[i];
    area += Math.PI * r * r;
    vol += (4.0 / 3.0) * Math.PI * r * r * r;
    hyp += 0.5 * Math.PI * Math.PI * r * r * r * r;
  }
  const xy: Vec2[] = points3.map((q) => [q[0], q[1]]);
  return {
    points4,
    points3,
    radii3,
    sequence: base.sequence.slice(),
    metrics: {
      elementCount: points4.length,
      sumDiscArea: area,
      sumBallVolume: vol,
      sumBallHypervolume: hyp,
      projectedUnionArea: unionArea(xy, radii3, JULIA151_COVERAGE_CELL),
      hiddenShare: n2 > 0 ? w2 / n2 : 0,
      xwVisibleShiftRms: Math.sqrt(shift2 / points4.length),
      zMin,
      zMax,
      wMin,
      wMax,
      orthogonalityError: err,
    },
  };
}
