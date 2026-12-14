import { describe, expect, it } from "vitest";
import { crossSection } from "./section";

describe("cross-section with the field", () => {
  it("cuts a ball through its centre in a disc of the full radius", () => {
    const s = crossSection([[0, 0, 0]], [0.5], 0);
    expect(s.discs).toHaveLength(1);
    expect(s.discs[0].r).toBeCloseTo(0.5, 12);
    expect(s.area).toBeCloseTo(Math.PI * 0.25, 2);
  });

  it("shrinks as the field moves away from the centre: r' = √(r² − d²)", () => {
    expect(crossSection([[0, 0, 0.3]], [0.5], 0).discs[0].r).toBeCloseTo(0.4, 12);
    expect(crossSection([[0, 0, -0.3]], [0.5], 0).discs[0].r).toBeCloseTo(0.4, 12);
  });

  it("is empty when the field does not touch the ball", () => {
    expect(crossSection([[0, 0, 1]], [0.5], 0).discs).toHaveLength(0);
    expect(crossSection([[0, 0, 1]], [0.5], 0).area).toBe(0);
  });
});
