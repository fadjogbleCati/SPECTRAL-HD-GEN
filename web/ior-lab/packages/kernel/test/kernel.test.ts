import { describe, expect, it } from "vitest";
import { julia151, julia151Base, norm4, orthogonalityError, PLANES, project4to3, rotate4, rotatePoint, unionArea } from "../src";

describe("rotate4", () => {
  it.each(PLANES)("is orthogonal and preserves the norm in %s", (plane) => {
    const m = rotate4(plane, 0.7);
    expect(orthogonalityError(m)).toBeLessThan(1e-15);
    const p: [number, number, number, number] = [1, -2, 3, 0.5];
    expect(norm4(rotatePoint(p, plane, 0.7))).toBeCloseTo(norm4(p), 12);
  });

  it("moves x into w for a 90° XW rotation", () => {
    const q = rotatePoint([1, 2, 3, 0], "XW", Math.PI / 2);
    expect(q[0]).toBeCloseTo(0, 12);
    expect(q[1]).toBe(2);
    expect(q[2]).toBe(3);
    expect(q[3]).toBeCloseTo(1, 12);
  });
});

describe("project", () => {
  it("scales by d/(d-w) in perspective and refuses points behind the centre", () => {
    expect(project4to3([1, 1, 1, 1], { mode: "perspective", distance: 3 })[0]).toBeCloseTo(1.5, 12);
    expect(() => project4to3([0, 0, 0, 3], { mode: "perspective", distance: 3 })).toThrow(RangeError);
  });
});

describe("julia151", () => {
  it("has one centre and five spirals of 30", () => {
    const b = julia151Base();
    expect(b.points).toHaveLength(151);
    expect(b.sequence.filter((s) => s === 0)).toHaveLength(1);
    for (let j = 1; j <= 5; j++) expect(b.sequence.filter((s) => s === j)).toHaveLength(30);
  });

  it("keeps the ground formation independent of the hidden depths (P_xy(H) = C)", () => {
    const a = julia151({ yzDeg: 0, xzDeg: 0, xwDeg: 0, spatialDepth: 1, hyperspatialDepth: 1 });
    const b = julia151({ yzDeg: 0, xzDeg: 0, xwDeg: 0, spatialDepth: 0.2, hyperspatialDepth: 1.9 });
    a.points3.forEach((p, i) => {
      expect(p[0]).toBeCloseTo(b.points3[i][0], 14);
      expect(p[1]).toBeCloseTo(b.points3[i][1], 14);
    });
    expect(a.metrics.xwVisibleShiftRms).toBe(0);
  });

  it("an XW rotation changes the visible pattern, not the element measures", () => {
    const a = julia151({ xwDeg: 0 });
    const b = julia151({ xwDeg: 50 });
    expect(b.metrics.xwVisibleShiftRms).toBeGreaterThan(0.05);
    expect(b.metrics.sumDiscArea).toBeCloseTo(a.metrics.sumDiscArea, 14);
  });

  it("measures a unit disc as about π", () => {
    expect(unionArea([[0, 0]], [1], 0.002)).toBeCloseTo(Math.PI, 1);
  });
});
