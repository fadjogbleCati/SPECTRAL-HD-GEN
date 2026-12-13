import { describe, expect, it } from "vitest";
import { observerCamera, toScreen } from "./camera";

describe("observer camera", () => {
  it("top view shows the ground with x to the right and y up", () => {
    const cam = observerCamera(90, 0, "orthographic");
    const [sx, sy] = toScreen(cam, [1, 0, 0])!;
    const [tx, ty] = toScreen(cam, [0, 1, 0])!;
    expect(sx).toBeCloseTo(1, 4);
    expect(sy).toBeCloseTo(0, 4);
    expect(tx).toBeCloseTo(0, 4);
    expect(ty).toBeCloseTo(1, 4);
  });

  it("foreshortens the ground by sin(viewing angle)", () => {
    const cam = observerCamera(30, 0, "orthographic");
    const [, y] = toScreen(cam, [0, 1, 0])!;
    expect(y).toBeCloseTo(Math.sin(Math.PI / 6), 10);
  });

  it("at eye level (0°) the field collapses to the horizon line", () => {
    const cam = observerCamera(0, 0, "orthographic");
    expect(toScreen(cam, [0, 1, 0])![1]).toBeCloseTo(0, 10);
  });

  it("azimuth turns the observer around the formation", () => {
    const cam = observerCamera(90, 90, "orthographic");
    const [sx, sy] = toScreen(cam, [1, 0, 0])!;
    expect(Math.hypot(sx, sy)).toBeCloseTo(1, 6);
    expect(Math.abs(sy)).toBeCloseTo(1, 4);
  });
});

describe("ground clipping", () => {
  it("keeps every clipped vertex projectable (no vertex lost on the near plane)", async () => {
    const { clipInFront } = await import("./camera");
    const cam = observerCamera(15, -67, "perspective");
    const F = 40;
    const poly = clipInFront(cam, [[-F, -F, 0], [F, -F, 0], [F, F, 0], [-F, F, 0]]);
    expect(poly.length).toBeGreaterThanOrEqual(4);
    expect(poly.every((p) => toScreen(cam, p) !== null)).toBe(true);
  });
});
