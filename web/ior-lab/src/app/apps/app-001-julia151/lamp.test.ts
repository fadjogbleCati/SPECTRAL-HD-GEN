import { describe, expect, it } from "vitest";
import { lampShadow, polygonArea } from "./lamp";

describe("point-lamp shadow", () => {
  it("is a circle of radius L·tan(asin(r/(L−h))) for a ball straight under the lamp", () => {
    const L = 5;
    const h = 2;
    const r = 0.5;
    const { polygons } = lampShadow([[0, 0, h]], [r], 0, [0, 0, L], 360);
    const R = L * Math.tan(Math.asin(r / (L - h)));
    for (const [x, y] of polygons[0]) expect(Math.hypot(x, y)).toBeCloseTo(R, 10);
  });

  it("grows as the ball rises towards the lamp, unlike the footprint", () => {
    const area = (h: number) => polygonArea(lampShadow([[0.3, 0.2, h]], [0.2], 0, [0, 0, 6], 256).polygons[0]);
    expect(area(1)).toBeLessThan(area(3));
    expect(area(3)).toBeLessThan(area(5));
    // A very high lamp tends to the overhead footprint πr².
    const far = polygonArea(lampShadow([[0.3, 0.2, 1]], [0.2], 0, [0, 0, 1e6], 1024).polygons[0]);
    expect(far).toBeCloseTo(Math.PI * 0.04, 3);
  });

  it("casts no shadow for a ball under the field or level with the lamp", () => {
    expect(lampShadow([[0, 0, -1]], [0.2], 0, [0, 0, 5]).polygons).toHaveLength(0);
    expect(lampShadow([[1, 0, 5]], [0.2], 0, [0, 0, 5]).skipped).toBe(1);
  });

  it("is an off-centre ellipse stretched away from the lamp for a ball to the side", () => {
    const { polygons } = lampShadow([[1, 0, 2]], [0.3], 0, [0, 0, 4], 360);
    const xs = polygons[0].map((q) => q[0]);
    const ys = polygons[0].map((q) => q[1]);
    const xr = Math.max(...xs) - Math.min(...xs);
    const yr = Math.max(...ys) - Math.min(...ys);
    expect(xr).toBeGreaterThan(yr);
    expect(Math.min(...xs)).toBeGreaterThan(1);
  });
});
