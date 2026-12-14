/**
 * Shadow cast on the field by a point lamp. Unlike the footprint P_xy (light from straight above, parallel rays),
 * a lamp at finite height makes the shadow depend on how high the object is: the closer an element is to the lamp,
 * the larger its shadow.
 *
 * Exact for spheres: the rays from the lamp that graze a ball form a cone with apex at the lamp and half-angle
 * α = asin(r / |c − L|); its intersection with the field plane is the shadow (an ellipse), sampled here as a polygon.
 */
export type Pt2 = [number, number];
type V3 = [number, number, number];

export interface LampShadow {
  polygons: Pt2[][];
  /** Balls that cast no bounded shadow: under the field, at or above the lamp height, or enclosing the lamp. */
  skipped: number;
}

export function lampShadow(
  points3: readonly (readonly number[])[],
  radii3: readonly number[],
  groundZ: number,
  lamp: V3,
  samples = 48,
): LampShadow {
  const polygons: Pt2[][] = [];
  let skipped = 0;
  points3.forEach((p, i) => {
    const r = radii3[i];
    const c: V3 = [p[0], p[1], p[2]];
    const d: V3 = [c[0] - lamp[0], c[1] - lamp[1], c[2] - lamp[2]];
    const dist = Math.hypot(d[0], d[1], d[2]);
    // Entirely under the field (nothing above ground to cast a shadow) or the lamp inside the ball.
    if (c[2] + r <= groundZ || dist <= r) {
      skipped++;
      return;
    }
    const a: V3 = [d[0] / dist, d[1] / dist, d[2] / dist];
    const sinA = r / dist;
    const cosA = Math.sqrt(1 - sinA * sinA);
    // Orthonormal u, v perpendicular to the cone axis a.
    const ref: V3 = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let u: V3 = [a[1] * ref[2] - a[2] * ref[1], a[2] * ref[0] - a[0] * ref[2], a[0] * ref[1] - a[1] * ref[0]];
    const ul = Math.hypot(u[0], u[1], u[2]);
    u = [u[0] / ul, u[1] / ul, u[2] / ul];
    const v: V3 = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
    const poly: Pt2[] = [];
    for (let k = 0; k < samples; k++) {
      const t = (2 * Math.PI * k) / samples;
      const ct = Math.cos(t);
      const st = Math.sin(t);
      const dir: V3 = [
        cosA * a[0] + sinA * (ct * u[0] + st * v[0]),
        cosA * a[1] + sinA * (ct * u[1] + st * v[1]),
        cosA * a[2] + sinA * (ct * u[2] + st * v[2]),
      ];
      // Every grazing ray must go down to the field, otherwise the shadow is unbounded (ball at or above the lamp).
      if (dir[2] >= -1e-6) {
        skipped++;
        return;
      }
      const s = (groundZ - lamp[2]) / dir[2];
      poly.push([lamp[0] + s * dir[0], lamp[1] + s * dir[1]]);
    }
    polygons.push(poly);
  });
  return { polygons, skipped };
}

/** Area of a simple polygon (shoelace). */
export function polygonArea(poly: readonly Pt2[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
}
