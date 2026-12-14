import type { Vec2, Vec3, Vec4 } from "./vectors";

export type ProjectionMode = "orthographic" | "perspective";

export interface ProjectionOptions {
  mode?: ProjectionMode;
  /** Viewer distance along the dropped axis (perspective only). */
  distance?: number;
}

/** Perspective factor d / (d − h). Throws when the point is at or behind the projection centre. */
export function perspectiveFactor(hidden: number, distance: number): number {
  const denom = distance - hidden;
  if (denom <= 1e-12) throw new RangeError("The point lies at or behind the projection centre.");
  return distance / denom;
}

/** R⁴ → R³: orthographic drops w; perspective scales (x, y, z) by d / (d − w). */
export function project4to3(p: Vec4, { mode = "orthographic", distance = 3 }: ProjectionOptions = {}): Vec3 {
  if (mode === "orthographic") return [p[0], p[1], p[2]];
  const f = perspectiveFactor(p[3], distance);
  return [p[0] * f, p[1] * f, p[2] * f];
}

/** R³ → R²: orthographic drops z; perspective scales (x, y) by d / (d − z). */
export function project3to2(p: Vec3, { mode = "orthographic", distance = 3 }: ProjectionOptions = {}): Vec2 {
  if (mode === "orthographic") return [p[0], p[1]];
  const f = perspectiveFactor(p[2], distance);
  return [p[0] * f, p[1] * f];
}

/** Convenience: the full chain R⁴ → R³ → R². */
export const project = (p: Vec4, to3: ProjectionOptions = {}, to2: ProjectionOptions = {}): Vec2 =>
  project3to2(project4to3(p, to3), to2);
