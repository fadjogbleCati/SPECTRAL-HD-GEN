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

describe("framing above a lowered field", () => {
  it("keeps the base framing when the field touches the object, and steps back as it drops", async () => {
    const { framing, CAMERA_DISTANCE } = await import("./camera");
    expect(framing(-1.3).distance).toBeCloseTo(CAMERA_DISTANCE, 10);
    // In the plane (field at z = 0): the original camera, aimed at the origin.
    expect(framing(0)).toMatchObject({ targetZ: 0, distance: CAMERA_DISTANCE });
    expect(framing(-3.5).distance).toBeGreaterThan(CAMERA_DISTANCE);
    expect(framing(-3.5).targetZ).toBeLessThan(0);
    // Object below the field: aim between them, upwards.
    expect(framing(3.5).targetZ).toBeGreaterThan(0);
    expect(framing(3.5).distance).toBeCloseTo(framing(-3.5).distance, 10);
  });

  it("orbits around the target, not the origin", () => {
    const cam = observerCamera(90, 0, "orthographic", [1, 2, 0]);
    const [x, y] = toScreen(cam, [1, 2, -1])!;
    // The camera stops at 89.999°, so a point 1 below the target is off by ~2e-5.
    expect(x).toBeCloseTo(0, 4);
    expect(y).toBeCloseTo(0, 4);
  });
});
