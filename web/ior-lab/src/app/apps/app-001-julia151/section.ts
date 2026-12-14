import { unionArea } from "@ior/hdgen-kernel";

/** One disc of the cross-section: where a ball of the 3D object meets the field plane z = groundZ. */
export interface SectionDisc {
  index: number;
  x: number;
  y: number;
  r: number;
}

export interface CrossSection {
  discs: SectionDisc[];
  /** Area of the section with overlaps removed (0.005 raster, as for the footprint). */
  area: number;
}

/**
 * Cross-section of the 3D object (balls of radius r at points3) with the field plane z = groundZ.
 * A ball whose centre is at distance d from the plane cuts it in a disc of radius √(r² − d²) when |d| < r.
 * Unlike the footprint P_xy, which ignores z, the cross-section depends on where the field is.
 */
export function crossSection(points3: readonly (readonly number[])[], radii3: readonly number[], groundZ: number): CrossSection {
  const discs: SectionDisc[] = [];
  points3.forEach((p, i) => {
    const d = p[2] - groundZ;
    const r = radii3[i];
    if (Math.abs(d) < r) discs.push({ index: i, x: p[0], y: p[1], r: Math.sqrt(r * r - d * d) });
  });
  const area = discs.length ? unionArea(discs.map((s) => [s.x, s.y] as [number, number]), discs.map((s) => s.r), 0.005) : 0;
  return { discs, area };
}
