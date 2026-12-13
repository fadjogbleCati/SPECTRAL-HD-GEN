import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { julia151, project3to2, project4to3, rotatePoint, deg2rad, type Plane4, type Vec4, type Julia151Params } from "../src";

/**
 * Conformance with the C# kernel (HdGen.Geometry): every number in contracts/golden/kernel-v1.json
 * must be reproduced to within its tolerance (1e-9).
 */
const goldenPath = fileURLToPath(new URL("../../../../../contracts/golden/kernel-v1.json", import.meta.url));
const golden = JSON.parse(readFileSync(goldenPath, "utf8"));
const tol: number = golden.tolerance;

let compared = 0;
function close(actual: number | number[] | number[][], expected: number | number[] | number[][], where: string) {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), where).toBe(true);
    expect((actual as unknown[]).length, where).toBe(expected.length);
    expected.forEach((e, i) => close((actual as never[])[i], e, `${where}[${i}]`));
    return;
  }
  const diff = Math.abs((actual as number) - expected);
  if (!(diff <= tol)) throw new Error(`${where}: expected ${expected}, got ${actual} (|Δ| = ${diff})`);
  compared++;
}

describe("golden vectors (C# ↔ TS, tolerance 1e-9)", () => {
  it("uses tolerance 1e-9", () => expect(tol).toBe(1e-9));

  it("rotate4", () => {
    for (const c of golden.rotate4) {
      close(rotatePoint(c.input as Vec4, c.plane as Plane4, deg2rad(c.thetaDeg)), c.expected, `rotate4 ${c.plane} ${c.thetaDeg}`);
    }
  });

  it("project 4→3→2", () => {
    for (const c of golden.project) {
      const o3 = project4to3(c.input, { mode: "orthographic" });
      close(o3, c.orthographic3, "o3");
      close(project4to3(c.input, { mode: "perspective", distance: c.distance }), c.perspective3, "p3");
      close(project3to2(o3, { mode: "orthographic" }), c.orthographic2, "o2");
      close(project3to2(o3, { mode: "perspective", distance: c.distance }), c.perspective2, "p2");
    }
  });

  it("julia151 points, radii and metrics", () => {
    for (const [k, c] of (golden.julia151 as { params: Julia151Params; points4: number[][]; points3: number[][]; radii3: number[]; sequence: number[]; metrics: Record<string, number> }[]).entries()) {
      const r = julia151(c.params);
      close(r.points4, c.points4, `julia[${k}].points4`);
      close(r.points3, c.points3, `julia[${k}].points3`);
      close(r.radii3, c.radii3, `julia[${k}].radii3`);
      close(r.sequence, c.sequence, `julia[${k}].sequence`);
      for (const [name, value] of Object.entries(c.metrics)) {
        close(r.metrics[name as keyof typeof r.metrics], value, `julia[${k}].metrics.${name}`);
      }
    }
    expect(compared).toBeGreaterThan(5000);
  });
});
