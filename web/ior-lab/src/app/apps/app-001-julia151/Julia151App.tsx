"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { julia151, type Julia151Result } from "@ior/hdgen-kernel";
import {
  AppShell,
  CaveatPanel,
  ControlGroup,
  MathPanel,
  Presets,
  ResultsPanel,
  Segmented,
  Slider,
  Toggle,
  Toolbar,
  toCsv,
  useHashParams,
  type ResultRow,
} from "@ior/ui-kit";
import { api, withTimeout } from "@/lib/api/client";
import type { AppInfo } from "@/lib/catalog";
import { CAVEATS, FORMULAS } from "./content";
import { GroundView } from "./GroundView";
import { crossSection } from "./section";
import { lampShadow } from "./lamp";
import type { CameraMode, ColourMode, RenderMode } from "./Julia151Scene";
import type { LiveView } from "./camera";

const Scene = dynamic(() => import("./Julia151Scene"), {
  ssr: false,
  loading: () => <div className="iorl-canvas" aria-busy="true" />,
});

const DEFAULTS = {
  viewingAngle: 55,
  azimuth: -20,
  spatialDepth: 1,
  hyperDepth: 1,
  yz: 19,
  xz: 12,
  xw: 0,
  mode: "solid",
  colour: "sequence",
  camera: "perspective",
  projection: "orthographic",
  distance: 3,
  grid: true,
  drop: false,
  field: "plane",
  height: 1.8,
  section: true,
  light: "overhead",
  lamp: 5,
  footprint: true,
  panX: 0,
  panY: 0,
  animate: false,
  ground: "split",
};
type P = typeof DEFAULTS;

const ALLOWED = {
  mode: ["solid", "wireframe", "shadow"],
  colour: ["sequence", "hidden"],
  camera: ["perspective", "orthographic"],
  projection: ["orthographic", "perspective"],
  ground: ["off", "split", "inset"],
  field: ["plane", "above"],
  light: ["overhead", "lamp"],
} as const;

type GroundMode = "off" | "split" | "inset";

type ServerCheck = { state: "idle" | "checking" | "agree" | "differ" | "unavailable"; maxDiff?: number };

const pct = (v: number) => `${Math.round(v * 100)}`;
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export default function Julia151App({ app, refs }: { app: AppInfo; refs: string }) {
  const { params: p, set, patch, reset, shareUrl } = useHashParams<P>(DEFAULTS, ALLOWED);
  const stageRef = useRef<HTMLDivElement>(null);

  const kernelParams = useMemo(
    () => ({
      yzDeg: p.yz,
      xzDeg: p.xz,
      xwDeg: p.xw,
      spatialDepth: p.spatialDepth,
      hyperspatialDepth: p.hyperDepth,
      projection: p.projection as "orthographic" | "perspective",
      projectionDistance: p.distance,
    }),
    [p.yz, p.xz, p.xw, p.spatialDepth, p.hyperDepth, p.projection, p.distance],
  );
  const result: Julia151Result = useMemo(() => julia151(kernelParams), [kernelParams]);
  const m = result.metrics;
  // In the plane: the field is z = 0, through the object (the original view). Hovering: the object centre is at
  // height h above the field, so the field is z = −h; h can go to 0 and below, taking the object through the field.
  // The field does not depend on the rotation, so it stays still during the XW animation.
  const groundZ = p.field === "plane" ? 0 : -p.height;
  const section = useMemo(() => crossSection(result.points3, result.radii3, groundZ), [result, groundZ]);
  // Drawn when hovering only, so the in-plane view stays exactly as it was.
  const showSection = p.field === "above" && p.section;
  // Point lamp above the object centre, at height `lamp` above the field (hovering mode only).
  const lampOn = p.field === "above" && p.light === "lamp";
  const lampPos = useMemo<[number, number, number]>(() => [0, 0, groundZ + p.lamp], [groundZ, p.lamp]);
  const lamp = useMemo(
    () => (lampOn ? { position: lampPos, ...lampShadow(result.points3, result.radii3, groundZ, lampPos) } : null),
    [lampOn, lampPos, result, groundZ],
  );

  // Animate the XW rotation.
  useEffect(() => {
    if (!p.animate) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      patch({ xw: +wrap180(p.xw + 30 * dt).toFixed(2) });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [p.animate, p.xw, patch]);

  // Optional cross-check with the C# kernel through IorLab.Api (the generated TS client).
  const [server, setServer] = useState<ServerCheck>({ state: "idle" });
  // Live camera of the 3D view, at most once per animation frame, so the ground view follows mouse moves as they happen.
  const [live, setLive] = useState<LiveView | null>(null);
  const pendingLive = useRef<LiveView | null>(null);
  const onLive = useCallback((v: LiveView) => {
    const first = pendingLive.current === null;
    pendingLive.current = v;
    if (first)
      requestAnimationFrame(() => {
        setLive(pendingLive.current);
        pendingLive.current = null;
      });
  }, []);
  useEffect(() => {
    if (p.animate) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setServer({ state: "checking" });
      try {
        const { data } = await withTimeout(api.POST("/api/geometry/julia151", { body: kernelParams }), 3000);
        if (cancelled) return;
        if (!data) return setServer({ state: "unavailable" });
        let maxDiff = 0;
        data.points4.forEach((q, i) => q.forEach((v, k) => (maxDiff = Math.max(maxDiff, Math.abs(v - result.points4[i][k])))));
        setServer({ state: maxDiff <= 1e-9 ? "agree" : "differ", maxDiff });
      } catch {
        if (!cancelled) setServer({ state: "unavailable" });
      }
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [kernelParams, result, p.animate]);

  const rows: ResultRow[] = [
    { key: "elements", label: "Elements (1 + 5 × 30)", value: String(m.elementCount) },
    { key: "disc-area", label: "Σ disc area  Σπr²", value: m.sumDiscArea, digits: 5, unit: "u²" },
    {
      key: "shadow-area",
      label: "Shadow area on the ground (overlaps removed)",
      value: m.projectedUnionArea,
      digits: 5,
      unit: "u²",
      hint: "Union of the projected discs, measured on a 0.005 raster",
    },
    { key: "overlap", label: "Overlap of the projected discs", value: `${((1 - m.projectedUnionArea / m.sumDiscArea) * 100).toFixed(2)} %` },
    {
      key: "section",
      label: "Cross-section with the field",
      value: section.discs.length ? `${section.discs.length} discs · ${section.area.toFixed(4)} u²` : "none (the object does not reach the field)",
      hint: "Where the balls cut the field plane: radius √(r² − d²), d = distance of the centre from the field. Changes with height, unlike the footprint",
    },
    ...(lamp
      ? [
          {
            key: "lamp",
            label: "Point-lamp shadow, magnification at the object centre",
            value: p.height < p.lamp ? `× ${(p.lamp / (p.lamp - p.height)).toFixed(3)} · ${lamp.polygons.length} shadows` : "object at or above the lamp: no bounded shadow",
            hint: "A point at height h under a lamp at height L casts its shadow scaled by L / (L − h) from the foot of the lamp; elements under the field or level with the lamp cast none",
          },
        ]
      : []),
    { key: "ball-volume", label: "Σ 3-ball volume  Σ⁴⁄₃πr³", value: m.sumBallVolume, digits: 6, unit: "u³" },
    { key: "hypervolume", label: "Σ 4-ball hypervolume  Σ½π²r⁴", value: m.sumBallHypervolume, unit: "u⁴" },
    { key: "hidden-share", label: "Share of ‖p‖² in the hidden w", value: `${(m.hiddenShare * 100).toFixed(2)} %` },
    {
      key: "xw-shift",
      label: "Visible shift caused by XW (RMS)",
      value: m.xwVisibleShiftRms,
      digits: 5,
      unit: "u",
      hint: "RMS displacement of the projected centres against the same view with XW = 0",
    },
    { key: "z-range", label: "z range", value: `${m.zMin.toFixed(3)} … ${m.zMax.toFixed(3)}` },
    { key: "w-range", label: "w range (hidden)", value: `${m.wMin.toFixed(3)} … ${m.wMax.toFixed(3)}` },
    { key: "ortho", label: "Rotation check  max|RᵀR − I|", value: m.orthogonalityError },
    {
      key: "server",
      label: "C# kernel (IorLab.Api) agreement",
      value:
        server.state === "agree"
          ? `agrees, max |Δ| ${server.maxDiff!.toExponential(1)}`
          : server.state === "differ"
            ? `DIFFERS, max |Δ| ${server.maxDiff!.toExponential(2)}`
            : server.state === "checking"
              ? "checking…"
              : server.state === "unavailable"
                ? "offline: browser kernel only"
                : p.animate
                  ? "paused while animating"
                  : "—",
    },
  ];

  const getCsv = useCallback(
    () =>
      toCsv(
        ["index", "sequence", "x", "y", "z", "w", "x3", "y3", "z3", "radius3"],
        result.points4.map((q, i) => [i, result.sequence[i], ...q, ...result.points3[i], result.radii3[i]]),
      ),
    [result],
  );

  const getJson = useCallback(
    () => ({
      app: app.id,
      title: app.title,
      evidence: { level: app.evidenceLevel, caveats: "Parametric approximation, not a survey-accurate digitization. Resemblance is not evidence of origin." },
      kernel: "@ior/hdgen-kernel 0.1.0",
      exportedAt: new Date().toISOString(),
      parameters: p,
      metrics: m,
    }),
    [app, p, m],
  );


  // The live camera angle (follows the mouse during a drag); the saved parameter otherwise.
  const shownAngle = live ? live.elevation : p.viewingAngle;
  const viewName = shownAngle >= 89.5 ? "Top view (2D)" : shownAngle <= 0.5 ? "Side view" : `Spatial view (3D) · ${shownAngle.toFixed(0)}°`;
  const modeName = { solid: "Solid", wireframe: "Wireframe", shadow: "Shadow" }[p.mode as RenderMode];

  const viewport = (
    <div className="iorl-stage" ref={stageRef}>
      <Toolbar target={stageRef} fileBase="app-001-julia151" onReset={reset} getJson={getJson} getCsv={getCsv} getUrl={shareUrl} />
      <div className={`iorl-stage-body${p.ground === "split" ? " is-split" : ""}`}>
        <div className="iorl-pane">
        <Scene
          result={result}
          mode={p.mode as RenderMode}
          colour={p.colour as ColourMode}
          elevation={p.viewingAngle}
          azimuth={p.azimuth}
          camera={p.camera as CameraMode}
          grid={p.grid}
          dropLines={p.drop}
          groundZ={groundZ}
          footprint={p.field === "above" && p.footprint}
          wideField={p.field === "above"}
          section={showSection ? section.discs : []}
          lamp={lamp ? { position: lamp.position, shadow: lamp.polygons } : null}
          panX={p.panX}
          panY={p.panY}
          onView={(e, a, x, y) => patch({ viewingAngle: e, azimuth: a, panX: x, panY: y })}
          onLive={onLive}
        />
        <div className="iorl-overlay" style={{ left: 14, top: 10 }}>
          <strong>{modeName}</strong>
          {p.xw !== 0 ? ` · XW rotation ${p.xw.toFixed(0)}°` : ""}
          <br />
          {viewName}
        </div>
        <div className="iorl-overlay" style={{ left: 14, bottom: 10 }}>
          ℝ⁴ → ℝ³ → ℝ²
        </div>
        {p.ground !== "inset" ? (
          <div className="iorl-overlay" style={{ right: 14, bottom: 10 }}>
            JULIA-151
          </div>
        ) : null}
        {p.colour === "hidden" ? (
          <div className="iorl-overlay" style={{ right: 14, top: 10, textAlign: "right" }}>
            colour = hidden w<br />
            <span style={{ color: "#3d7bf0" }}>− w</span> · <span style={{ color: "#dfe6f2" }}>0</span> · <span style={{ color: "#e0a526" }}>+ w</span>
          </div>
        ) : null}
        </div>
        {p.ground !== "off" ? (
          <div className={`iorl-pane iorl-pane-fixed${p.ground === "inset" ? " is-inset" : ""}`}>
            <GroundView result={result} xw={p.xw} elevation={p.viewingAngle} azimuth={p.azimuth} camera={p.camera as CameraMode} groundZ={groundZ} panX={p.panX} panY={p.panY} section={showSection ? section.discs : []} lampShadow={lamp ? lamp.polygons : []} live={live} />
          </div>
        ) : null}
      </div>
    </div>
  );

  const controls = (
    <>
      <ControlGroup title="View (3D spatial reconstruction)">
        <Presets
          label="Views"
          presets={[
            { id: "top", label: "Top view", title: "2D: the ground formation", onSelect: () => patch({ viewingAngle: 90, azimuth: 0 }), active: p.viewingAngle >= 89.5 },
            { id: "spatial", label: "Spatial view", title: "3D at 55°", onSelect: () => patch({ viewingAngle: 55 }), active: p.viewingAngle === 55 },
            { id: "side", label: "Side view", title: "Hidden height revealed", onSelect: () => patch({ viewingAngle: 0 }), active: p.viewingAngle <= 0.5 },
          ]}
        />
        <Slider label="Viewing angle" value={p.viewingAngle} min={0} max={90} step={1} unit="°" onChange={(v) => set("viewingAngle", v)} hint="90° = top view, 0° = side view" testId="viewing-angle" />
        <Slider label="Azimuth" value={p.azimuth} min={-180} max={180} step={1} unit="°" onChange={(v) => set("azimuth", v)} />
        <Slider label="Spatial depth" value={p.spatialDepth} min={0} max={1} step={0.01} unit=" %" format={pct} onChange={(v) => set("spatialDepth", v)} hint="Scale of the vertical coordinate z" testId="spatial-depth" />
        <Segmented
          label="Object and field"
          value={p.field as "plane" | "above"}
          options={[
            { value: "plane", label: "In the plane" },
            { value: "above", label: "Hovering above" },
          ]}
          onChange={(v) => set("field", v)}
          testId="field-position"
        />
        {p.field === "above" ? (
          <Segmented
            label="Light for the shadow"
            value={p.light as "overhead" | "lamp"}
            options={[
              { value: "overhead", label: "Straight down (P_xy)" },
              { value: "lamp", label: "Point lamp" },
            ]}
            onChange={(v) => set("light", v)}
            testId="light"
          />
        ) : null}
        {p.field === "above" && p.light === "lamp" ? (
          <Slider label="Lamp height above the field" value={p.lamp} min={0.5} max={12} step={0.1} onChange={(v) => set("lamp", v)} hint="The lamp hangs above the object centre; the nearer the object is to it, the larger the shadow" testId="lamp-height" />
        ) : null}
        {p.field === "above" ? (
          <Toggle label="Cross-section where the object cuts the field" checked={p.section} onChange={(v) => set("section", v)} />
        ) : null}
        {p.field === "above" ? (
        <Slider label="Height above the field" value={p.height} min={-3} max={4} step={0.05} onChange={(v) => set("height", v)} hint="Height of the object centre above the field: 0 = field through the centre, below 0 = under the field" testId="hover" />
        ) : null}
        {/* Only when hovering and not in Shadow mode, which always draws the shadows: elsewhere it would change nothing. */}
        {p.field === "above" && p.mode !== "shadow" ? (
          <Toggle label="Footprint on the field below the object" checked={p.footprint} onChange={(v) => set("footprint", v)} />
        ) : null}
        {p.panX !== 0 || p.panY !== 0 ? (
          <Presets
            label="Observer position"
            presets={[{ id: "centre", label: "Centre on the object", title: "Look at the object again", onSelect: () => patch({ panX: 0, panY: 0 }), active: false }]}
          />
        ) : null}
        <p className="iorl-hint">Drag to orbit · right-drag or Shift+drag to move across the field · wheel to zoom</p>
        <Segmented<GroundMode>
          label="Ground formation (what a 3D observer sees)"
          value={p.ground as GroundMode}
          options={[
            { value: "off", label: "Off" },
            { value: "split", label: "Side by side" },
            { value: "inset", label: "Inset" },
          ]}
          onChange={(v) => set("ground", v)}
          testId="ground-mode"
        />
        <Segmented<CameraMode>
          label="3D → 2D camera"
          value={p.camera as CameraMode}
          options={[
            { value: "perspective", label: "Perspective" },
            { value: "orthographic", label: "Orthographic" },
          ]}
          onChange={(v) => set("camera", v)}
        />
      </ControlGroup>
      <ControlGroup title="4D model">
        <Presets
          label="Projections"
          presets={[
            { id: "2d", label: "2D projection", title: "No rotation, top view: the ground formation C", onSelect: () => patch({ yz: 0, xz: 0, xw: 0, viewingAngle: 90, azimuth: 0, animate: false }) },
            { id: "3d", label: "3D projection", title: "YZ 19°, XZ 12° (Figure F31, solid)", onSelect: () => patch({ yz: 19, xz: 12, xw: 0, viewingAngle: 90, azimuth: 0, animate: false }) },
            { id: "4d", label: "4D rotation", title: "XW 50° (Figure F31, lower right)", onSelect: () => patch({ yz: 19, xz: 12, xw: 50, viewingAngle: 90, azimuth: 0, animate: false }) },
          ]}
        />
        <Segmented<RenderMode>
          label="Render mode"
          value={p.mode as RenderMode}
          options={[
            { value: "solid", label: "Solid" },
            { value: "wireframe", label: "Wireframe" },
            { value: "shadow", label: "Shadow" },
          ]}
          onChange={(v) => set("mode", v)}
          testId="render-mode"
        />
        <Slider label="YZ rotation" value={p.yz} min={-180} max={180} step={1} unit="°" onChange={(v) => set("yz", v)} testId="yz" />
        <Slider label="XZ rotation" value={p.xz} min={-180} max={180} step={1} unit="°" onChange={(v) => set("xz", v)} testId="xz" />
        <Slider label="XW rotation (4th dimension)" value={p.xw} min={-180} max={180} step={1} unit="°" onChange={(v) => set("xw", v)} hint="Mixes visible x with hidden w" testId="xw" />
        <Toggle label="Animate XW rotation" checked={p.animate} onChange={(v) => set("animate", v)} />
        <Slider label="Hyperspatial depth" value={p.hyperDepth} min={0} max={1} step={0.01} unit=" %" format={pct} onChange={(v) => set("hyperDepth", v)} hint="Scale of the hidden coordinate w" testId="hyper-depth" />
      </ControlGroup>
      <ControlGroup title="Projection and display">
        <Segmented
          label="4D → 3D projection"
          value={p.projection as "orthographic" | "perspective"}
          options={[
            { value: "orthographic", label: "Orthographic" },
            { value: "perspective", label: "Perspective" },
          ]}
          onChange={(v) => set("projection", v)}
        />
        {p.projection === "perspective" ? (
          <Slider label="4D viewer distance d" value={p.distance} min={2} max={10} step={0.1} onChange={(v) => set("distance", v)} />
        ) : null}
        <Segmented<ColourMode>
          label="Colour"
          value={p.colour as ColourMode}
          options={[
            { value: "sequence", label: "By sequence" },
            { value: "hidden", label: "By hidden w" },
          ]}
          onChange={(v) => set("colour", v)}
        />
        <Toggle label="Ground grid" checked={p.grid} onChange={(v) => set("grid", v)} />
        <Toggle label="Drop lines to the ground" checked={p.drop} onChange={(v) => set("drop", v)} />
      </ControlGroup>
    </>
  );

  return (
    <AppShell id={app.id} title={app.title} domain={app.domain} level={app.evidenceLevel} refs={refs} viewport={viewport} controls={controls}>
      <ResultsPanel rows={rows} />
      <section className="iorl-panel prose" aria-label="Explanation">
        <h2>What the model shows</h2>
        <p>
          The Julia Set formation found near Stonehenge in 1996 is documented as 151 circles along a curved, fractal-like path. This app
          rebuilds the three interactive models of framework v2.0, Appendix A, Case 01.
        </p>
        <h3>Step 1 · Spatial reconstruction</h3>
        <p>
          Each circle becomes a ball of the same radius and gains a height z. The top view is identical for every spatial depth: height is
          invisible on the ground. Lower the viewing angle to see it.
        </p>
        <h3>Step 2 · ℝ⁴ → ℝ³ → ℝ²</h3>
        <p>
          Suppose each ball lives in ℝ⁴ with a hidden coordinate w. Orthogonal projection drops w to give the 3D structure, then z to
          give the ground formation: P(x, y, z, w) = (x, y).
        </p>
        <h3>Step 3 · Julia-151 in 4D</h3>
        <p>
          One central ball and five spiral sequences of 30 make 151 four-dimensional balls. The YZ and XZ rotations turn the object in
          ordinary space. The XW rotation turns it through the fourth dimension and changes the visible pattern; the &ldquo;visible shift&rdquo;
          result measures by how much. The presets reproduce figure F31.
        </p>
        <h3>Ground formation view</h3>
        <p>
          A being that lives in three dimensions cannot see w. What it finds on the field is the projection of the object onto the ground
          plane: one flattened disc per element, P<sub>xy</sub>. The ground view draws that projection as a crop formation, seen through the
          same camera as the 3D view: the viewing angle and azimuth move the observer, from standing at the edge of the field (low angle)
          to the aerial photograph (90°).
          Turn the XW rotation and the formation on the field changes, although nothing visible to the 3D observer explains why. Choose <em>Hovering above</em> to lift the object off the field and see it and its footprint together: the footprint is
          the same at any height, because it records x and y only.
        </p>
        <h3>Footprint and cross-section</h3>
        <p>
          The footprint P<sub>xy</sub> keeps x and y and discards the height, so moving the object up or down cannot change it: the same
          shape whether the object hovers above the field or lies below it. The <em>cross-section</em> (orange) is different: it is where
          the balls actually cut the field plane, a disc of radius √(r² − d²) for a ball whose centre is at distance d from the field.
          It appears when the object reaches the field, grows to the full footprint of the balls the field passes through their centres,
          and vanishes again on the other side.
          A <em>point lamp</em> (Light for the shadow) is the case where the shadow does depend on height: a point at height h under a
          lamp at height L throws its shadow scaled by L / (L − h) from the foot of the lamp, so raising the object towards the lamp
          enlarges and spreads its shadow. Each ball casts the exact conic section of the cone of rays that graze it.
        </p>
      </section>
      <CaveatPanel level={app.evidenceLevel} caveats={CAVEATS}>
        <p className="iorl-hint">
          Even a mathematically exact reconstruction would establish geometric compatibility, not evidence of a higher-dimensional
          physical origin.
        </p>
      </CaveatPanel>
      <MathPanel formulas={FORMULAS} />
    </AppShell>
  );
}
