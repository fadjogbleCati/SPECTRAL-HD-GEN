"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Julia151Result } from "@ior/hdgen-kernel";
import type { SectionDisc } from "./section";
import type { Pt2 } from "./lamp";
import { clipInFront, framing, type LiveView, observerCamera, screenHalfExtent, toCamera, toScreen, type CameraKind } from "./camera";

type V3 = [number, number, number];

/**
 * What a 3D observer sees on the field: the rotated 4D object projected onto the ground plane (P_xy, one flattened
 * disc per element), looked at through the same camera as the 3D view — same viewing angle, azimuth and lens.
 * At 90° it is the aerial photograph; at low angles the formation is foreshortened towards the horizon.
 * Exact projection of the model, not a photograph or survey of the real formation.
 */
export function GroundView({
  result,
  xw,
  elevation,
  azimuth,
  camera,
  groundZ,
  panX,
  panY,
  section,
  lampShadow,
  live,
}: {
  result: Julia151Result;
  xw: number;
  elevation: number;
  azimuth: number;
  camera: CameraKind;
  /** Height of the field under the object (model z), as in the 3D view. */
  groundZ: number;
  panX: number;
  panY: number;
  /** Discs where the object cuts the field (empty when hidden or when the object does not reach it). */
  section: SectionDisc[];
  /** Shadow polygons cast on the field by the point lamp (empty unless the lamp is on). */
  lampShadow: Pt2[][];
  /** The 3D view's live camera; when given, the ground view follows it exactly (drag, pan, wheel zoom). */
  live?: LiveView | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([800, 600]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize([entry.contentRect.width, entry.contentRect.height]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scene = useMemo(() => {
    const fr = framing(groundZ);
    const cam = live
      ? observerCamera(live.elevation, live.azimuth, camera, live.target, live.distance)
      : observerCamera(elevation, azimuth, camera, [panX, panY, fr.targetZ], fr.distance);
    const g = groundZ;
    const [hw, hh] = screenHalfExtent(camera, size[0], size[1], live && live.orthoSpan > 0 ? live.orthoSpan : fr.orthoSpan);
    const S = (p: V3) => {
      const s = toScreen(cam, p);
      return s ? ([s[0], -s[1]] as [number, number]) : null; // SVG y points down
    };
    const poly = (pts: V3[]) =>
      clipInFront(cam, pts)
        .map(S)
        .filter((q): q is [number, number] => q !== null)
        .map((q) => `${q[0].toFixed(5)},${q[1].toFixed(5)}`)
        .join(" ");

    const F = 40;
    const field = poly([
      [-F, -F, g],
      [F, -F, g],
      [F, F, g],
      [-F, F, g],
    ]);

    // Crop rows and tramlines: ground lines clipped to the part in front of the observer and drawn with a fixed
    // on-screen stroke, so every row has the same thickness (thin filled strips rounded to uneven pixel widths).
    const line = (x: number) => {
      const seg = clipInFront(cam, [[x, -F, g], [x, F, g]]);
      const ends = seg.slice(0, 2).map(S);
      if (ends.length < 2 || !ends[0] || !ends[1]) return null;
      return { x1: ends[0][0], y1: ends[0][1], x2: ends[1][0], y2: ends[1][1] };
    };
    const rows = [];
    for (let k = -40; k <= 40; k++) rows.push(line(k * 0.3));
    const trams = [-0.62, -0.56, 0.48, 0.54].map((x) => line(x * 1.4));

    // Each element leaves a flattened disc; its outline is projected from four points on the ground.
    const r = cam.right;
    const back: V3 = [-r[1], r[0], 0]; // horizontal, pointing away from the observer
    const ellipse = (x: number, y: number, rad: number) => {
        const c: V3 = [x, y, g];
        const a = S([c[0] - r[0] * rad, c[1] - r[1] * rad, g]);
        const b = S([c[0] + r[0] * rad, c[1] + r[1] * rad, g]);
        const n = S([c[0] - back[0] * rad, c[1] - back[1] * rad, g]);
        const f = S([c[0] + back[0] * rad, c[1] + back[1] * rad, g]);
        if (!a || !b || !n || !f) return null;
        return {
          depth: toCamera(cam, c)[2],
          cx: (n[0] + f[0]) / 2,
          cy: (n[1] + f[1]) / 2,
          rx: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2,
          ry: Math.hypot(n[0] - f[0], n[1] - f[1]) / 2,
        };
    };
    const visible = <T,>(d: T | null): d is T => d !== null;
    const discs = result.points3
      .map((p, i) => ellipse(p[0], p[1], result.radii3[i]))
      .filter(visible)
      .sort((p, q) => q.depth - p.depth);
    const cuts = section.map((s) => ellipse(s.x, s.y, s.r)).filter(visible);
    const shadows = lampShadow.map((pg) => poly(pg.map(([x, y]) => [x, y, g] as V3))).filter((s) => s.length > 0);

    return { hw, hh, field, rows, trams, discs, cuts, shadows, elevation: cam.elevation, azimuth: live ? live.azimuth : azimuth };
  }, [result, elevation, azimuth, camera, size, groundZ, panX, panY, section, lampShadow, live]);

  const { hw, hh } = scene;
  const edge = Math.max(hw, hh) * 0.004;
  const view = scene.elevation >= 89.5 ? "aerial view" : `viewing angle ${scene.elevation.toFixed(0)}°, azimuth ${scene.azimuth.toFixed(0)}°`;

  return (
    <div ref={box} style={{ position: "absolute", inset: 0 }}>
      <svg
        className="ground-svg"
        viewBox={`${-hw} ${-hh} ${2 * hw} ${2 * hh}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Ground formation seen by a 3D observer, ${view}`}
        data-testid="ground-view"
      >
        <defs>
          <linearGradient id="ground-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6f93bd" />
            <stop offset="1" stopColor="#d9e3ea" />
          </linearGradient>
        </defs>
        <rect x={-hw} y={-hh} width={2 * hw} height={2 * hh} fill="url(#ground-sky)" />
        {scene.field ? <polygon points={scene.field} fill="#8a7a3c" /> : null}
        <g stroke="#7b6c33" strokeWidth={1.5} vectorEffect="non-scaling-stroke">
          {scene.rows.map((l, k) => (l ? <line key={k} {...l} vectorEffect="non-scaling-stroke" /> : null))}
        </g>
        <g stroke="#6a5c2b" strokeWidth={3} opacity={0.8}>
          {scene.trams.map((l, k) => (l ? <line key={k} {...l} vectorEffect="non-scaling-stroke" /> : null))}
        </g>
        {/* Outline pass under the fill pass: overlapping discs merge into one flattened area, as on a field. */}
        <g fill="#a8924f">
          {scene.discs.map((d, k) => (
            <ellipse key={k} cx={d.cx} cy={d.cy} rx={d.rx + edge} ry={d.ry + edge * (d.ry / Math.max(d.rx, 1e-9))} />
          ))}
        </g>
        <g fill="#e8d69c">
          {scene.discs.map((d, k) => (
            <ellipse key={k} cx={d.cx} cy={d.cy} rx={d.rx} ry={d.ry} />
          ))}
        </g>
        {/* Lamp shadow: depends on the height of the object, unlike the footprint. */}
        {/* Opaque shapes inside a translucent group: the union is darkened once, as a real shadow (no double darkening). */}
        <g fill="#2a2410" opacity={0.5} data-testid="ground-lamp-shadow">
          {scene.shadows.map((pts, k) => (
            <polygon key={k} points={pts} />
          ))}
        </g>
        {/* Cross-section: where the object itself cuts the field. Depends on the height, unlike the footprint. */}
        <g fill="#ff8a3d" fillOpacity={0.9} data-testid="ground-section">
          {scene.cuts.map((d, k) => (
            <ellipse key={k} cx={d.cx} cy={d.cy} rx={d.rx} ry={d.ry} />
          ))}
        </g>
      </svg>
      <div className="iorl-overlay ground-caption" style={{ left: 12, top: 10 }}>
        <strong>Ground formation</strong> · what a 3D observer sees on the field
        <br />
        P<sub>xy</sub> of the rotated 4D object · {view}
        {xw !== 0 ? ` · XW ${xw.toFixed(0)}°` : ""}
        {lampShadow.length ? (
          <>
            <br />
            <span style={{ color: "#2a2410" }}>■</span> shadow of the point lamp
          </>
        ) : null}
        {section.length ? (
          <>
            <br />
            <span style={{ color: "#ff8a3d" }}>■</span> where the object cuts the field
          </>
        ) : null}
      </div>
    </div>
  );
}
