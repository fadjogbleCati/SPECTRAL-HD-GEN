"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Julia151Result } from "@ior/hdgen-kernel";
import type { SectionDisc } from "./section";
import type { Pt2 } from "./lamp";
import { CAMERA_DISTANCE, CAMERA_FOV_DEG, MAX_ELEVATION, framing, type LiveView } from "./camera";

export type RenderMode = "solid" | "wireframe" | "shadow";
export type ColourMode = "sequence" | "hidden";
export type CameraMode = "perspective" | "orthographic";

export interface SceneProps {
  result: Julia151Result;
  mode: RenderMode;
  colour: ColourMode;
  /** Viewing angle above the ground plane, degrees (90 = top view, 0 = side view). */
  elevation: number;
  azimuth: number;
  camera: CameraMode;
  grid: boolean;
  dropLines: boolean;
  /** Height of the field (model z). The object stays centred at z = 0; the field is lowered beneath it. */
  groundZ: number;
  /** Draw the object's projection onto the field (the ground formation P_xy). */
  footprint: boolean;
  /** Hovering: a wide field to move about on; in the plane: the original small grid. */
  wideField: boolean;
  /** Discs where the object cuts the field. */
  section: SectionDisc[];
  /** Point lamp position (model coordinates) and the shadow it casts on the field; null when the lamp is off. */
  lamp: { position: [number, number, number]; shadow: Pt2[][] } | null;
  /** Point on the field the observer looks at (model x, y); moved by panning. */
  panX: number;
  panY: number;
  onView: (elevation: number, azimuth: number, panX: number, panY: number) => void;
  /** Called on every camera change (each frame of a drag or zoom), so the ground view can follow live. */
  onLive?: (view: LiveView) => void;
}

const CYAN = new THREE.Color("#4fc3e8");
const VIOLET = new THREE.Color("#9b87f5");
const COOL = new THREE.Color("#3d7bf0");
const NEUTRAL = new THREE.Color("#dfe6f2");
const WARM = new THREE.Color("#e0a526");
const DISTANCE = CAMERA_DISTANCE;

/** Model coordinates (x, y, z) with z up → three.js (x, z, −y) with y up. */
const toThree = (p: readonly number[], v: THREE.Vector3) => v.set(p[0], p[2], -p[1]);

function colours(result: Julia151Result, colour: ColourMode): THREE.Color[] {
  return result.points4.map((p, i) => {
    if (colour === "sequence") return result.sequence[i] <= 1 ? CYAN : VIOLET;
    const t = Math.max(-1, Math.min(1, p[3] / 0.5));
    return t < 0 ? NEUTRAL.clone().lerp(COOL, -t) : NEUTRAL.clone().lerp(WARM, t);
  });
}

function Balls({ result, cols, wireframe }: { result: Julia151Result; cols: THREE.Color[]; wireframe: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    result.points3.forEach((pt, i) => {
      const r = result.radii3[i];
      m.compose(toThree(pt, p), q, s.set(r, r, r));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, cols[i]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, result.points3.length]} frustumCulled={false}>
      <sphereGeometry args={[1, wireframe ? 10 : 32, wireframe ? 8 : 24]} />
      {wireframe ? <meshBasicMaterial wireframe transparent opacity={0.6} /> : <meshStandardMaterial roughness={0.32} metalness={0.06} />}
    </instancedMesh>
  );
}

/** The orthographic projection of every ball onto the field: the ground formation C = P_xy(H). */
function GroundShadows({ result, groundZ, color, opacity }: { result: Julia151Result; groundZ: number; color: string; opacity: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    result.points3.forEach((pt, i) => {
      const r = result.radii3[i];
      m.compose(p.set(pt[0], groundZ + 0.002, -pt[1]), q, s.set(r, r, 1));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, result.points3.length]} frustumCulled={false}>
      <circleGeometry args={[1, 40]} />
      {/* Stencil: each pixel of the field is drawn once, so overlapping discs form a union instead of stacking. */}
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        side={THREE.DoubleSide}
        stencilWrite
        stencilRef={1}
        stencilFunc={THREE.NotEqualStencilFunc}
        stencilZPass={THREE.ReplaceStencilOp}
      />
    </instancedMesh>
  );
}

/**
 * The cross-section with the field. Each disc lies inside the ball that makes it, so it is drawn without the depth
 * test (an x-ray view through that ball), on top of the footprint.
 */
function SectionDiscs({ section, groundZ }: { section: SectionDisc[]; groundZ: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    section.forEach((d, i) => {
      m.compose(p.set(d.x, groundZ + 0.004, -d.y), q, s.set(d.r, d.r, 1));
      mesh.setMatrixAt(i, m);
    });
    mesh.count = section.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  });
  if (!section.length) return null;
  return (
    <instancedMesh key={section.length} ref={ref} args={[undefined, undefined, section.length]} frustumCulled={false} renderOrder={10}>
      <circleGeometry args={[1, 40]} />
      <meshBasicMaterial color="#ff8a3d" transparent opacity={0.85} depthTest={false} depthWrite={false} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

/** The point lamp and the shadow it casts on the field (exact cone sections, as polygons). */
function Lamp({ lamp, groundZ }: { lamp: { position: [number, number, number]; shadow: Pt2[][] }; groundZ: number }) {
  const geo = useMemo(() => {
    const shapes = lamp.shadow.map((pg) => new THREE.Shape(pg.map(([x, y]) => new THREE.Vector2(x, y))));
    const g = new THREE.ShapeGeometry(shapes);
    g.rotateX(-Math.PI / 2); // model (x, y) on the field → three (x, ·, −y)
    g.translate(0, groundZ + 0.003, 0);
    return g;
  }, [lamp.shadow, groundZ]);
  useEffect(() => () => geo.dispose(), [geo]);
  const [lx, ly, lz] = lamp.position;
  const stem = useMemo(() => new Float32Array([lx, lz, -ly, lx, groundZ, -ly]), [lx, ly, lz, groundZ]);
  return (
    <>
      <mesh geometry={geo} renderOrder={5}>
        <meshBasicMaterial
          color="#05070d"
          transparent
          opacity={0.55}
          depthWrite={false}
          side={THREE.DoubleSide}
          stencilWrite
          stencilRef={2}
          stencilFunc={THREE.NotEqualStencilFunc}
          stencilZPass={THREE.ReplaceStencilOp}
        />
      </mesh>
      <mesh position={[lx, lz, -ly]}>
        <sphereGeometry args={[0.07, 20, 14]} />
        <meshBasicMaterial color="#ffe08a" />
      </mesh>
      <pointLight position={[lx, lz, -ly]} intensity={4} distance={0} decay={0} color="#ffe9b0" />
      <Segments positions={stem} color="#ffe08a" opacity={0.25} />
    </>
  );
}

function Segments({ positions, color, opacity }: { positions: Float32Array; color: string; opacity: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, [positions]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </lineSegments>
  );
}

function sequenceLines(result: Julia151Result): Float32Array {
  const out: number[] = [];
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  for (let i = 1; i < result.points3.length; i++) {
    if (result.sequence[i] === result.sequence[i - 1] && result.sequence[i] > 0) {
      toThree(result.points3[i - 1], v);
      toThree(result.points3[i], w);
      out.push(v.x, v.y, v.z, w.x, w.y, w.z);
    }
  }
  return new Float32Array(out);
}

function dropLinePositions(result: Julia151Result, groundZ: number): Float32Array {
  const out: number[] = [];
  result.points3.forEach((p) => out.push(p[0], p[2], -p[1], p[0], groundZ, -p[1]));
  return new Float32Array(out);
}

function CameraRig({ elevation, azimuth, panX, panY, groundZ }: { elevation: number; azimuth: number; panX: number; panY: number; groundZ: number }) {
  const lastAuto = useRef<number | null>(null);
  // The controls whose target this rig has set: until then their target is a default, not the observer orbit centre.
  const synced = useRef<unknown>(null);
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const e = THREE.MathUtils.degToRad(Math.min(MAX_ELEVATION, Math.max(0, elevation)));
    const a = THREE.MathUtils.degToRad(azimuth);
    const fr = framing(groundZ);
    const target = new THREE.Vector3(panX, fr.targetZ, -panY);
    // Keep the observer's distance if they zoomed with the wheel; otherwise follow the automatic framing.
    const current = controls && synced.current === controls ? camera.position.distanceTo(controls.target) : 0;
    const zoomed = current > 0 && lastAuto.current !== null && Math.abs(current - lastAuto.current) > 1e-3;
    const d = camera instanceof THREE.OrthographicCamera ? 10 : zoomed ? current : fr.distance;
    if (!(camera instanceof THREE.OrthographicCamera) && !zoomed) lastAuto.current = d;
    camera.position.set(target.x + d * Math.cos(e) * Math.sin(a), target.y + d * Math.sin(e), target.z + d * Math.cos(e) * Math.cos(a));
    camera.lookAt(target);
    if (controls) {
      controls.target.copy(target);
      controls.update();
      synced.current = controls;
    }
    invalidate();
  }, [camera, controls, elevation, azimuth, panX, panY, groundZ, invalidate]);
  return null;
}

function OrthoCamera({ span }: { span: number }) {
  const size = useThree((s) => s.size);
  return <OrthographicCamera makeDefault zoom={Math.min(size.width, size.height) / span} near={0.01} far={100} position={[0, 10, 0]} />;
}

export default function Julia151Scene(props: SceneProps) {
  const { result, mode, colour, elevation, azimuth, camera, grid, dropLines, groundZ, footprint, wideField, section, lamp, panX, panY, onView, onLive } = props;
  const cols = useMemo(() => colours(result, colour), [result, colour]);
  const lines = useMemo(() => sequenceLines(result), [result]);
  const drops = useMemo(() => dropLinePositions(result, groundZ), [result, groundZ]);

  return (
    <div className="iorl-canvas" data-testid="julia-canvas">
    <Canvas
      gl={{ preserveDrawingBuffer: true, antialias: true, stencil: true }}
      dpr={[1, 2]}
      frameloop="demand"
      aria-label="Julia-151 three-dimensional view"
    >
      <color attach="background" args={["#0a1122"]} />
      {camera === "orthographic" ? <OrthoCamera key="o" span={framing(groundZ).orthoSpan} /> : <PerspectiveCamera key="p" makeDefault fov={CAMERA_FOV_DEG} near={0.01} far={100} position={[0, DISTANCE, 0]} />}
      <OrbitControls
        key={camera}
        makeDefault
        enablePan
        enableDamping={false}
        screenSpacePanning={false}
        minPolarAngle={0}
        maxPolarAngle={Math.PI / 2}
        minDistance={1.5}
        maxDistance={20}
        onChange={(e) => {
          const c = e?.target as OrbitControlsImpl | undefined;
          if (!c || !onLive) return;
          const cam = c.object as THREE.PerspectiveCamera | THREE.OrthographicCamera;
          const el = c.domElement as HTMLElement | undefined;
          const minPx = el ? Math.max(1, Math.min(el.clientWidth, el.clientHeight)) : 1;
          onLive({
            elevation: 90 - THREE.MathUtils.radToDeg(c.getPolarAngle()),
            azimuth: THREE.MathUtils.radToDeg(c.getAzimuthalAngle()),
            target: [c.target.x, -c.target.z, c.target.y],
            distance: cam.position.distanceTo(c.target),
            orthoSpan: cam instanceof THREE.OrthographicCamera ? minPx / cam.zoom : 0,
          });
        }}
        onEnd={(e) => {
          const c = e?.target as OrbitControlsImpl | undefined;
          if (!c) return;
          onView(
            +(90 - THREE.MathUtils.radToDeg(c.getPolarAngle())).toFixed(1),
            +THREE.MathUtils.radToDeg(c.getAzimuthalAngle()).toFixed(1),
            +c.target.x.toFixed(3),
            +(-c.target.z).toFixed(3),
          );
        }}
      />
      <CameraRig elevation={elevation} azimuth={azimuth} panX={panX} panY={panY} groundZ={groundZ} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#9bd7ff", "#0a1122", 0.6]} />
      <directionalLight position={[3, 6, 4]} intensity={1.7} />
      {grid ? (
        // In the plane: the original 2.8-wide grid; hovering: a wider field to move about on.
        !wideField ? <gridHelper args={[2.8, 14, "#2c3d63", "#1b2740"]} /> : <gridHelper args={[12, 60, "#2c3d63", "#1b2740"]} position={[0, groundZ, 0]} />
      ) : null}
      {mode === "shadow" ? (
        <GroundShadows result={result} groundZ={groundZ} color="#5b6f9b" opacity={0.45} />
      ) : footprint ? (
        <GroundShadows result={result} groundZ={groundZ} color="#e8d69c" opacity={0.55} />
      ) : null}
      {lamp ? <Lamp lamp={lamp} groundZ={groundZ} /> : null}
      <SectionDiscs section={section} groundZ={groundZ} />
      {dropLines ? <Segments positions={drops} color="#9aa3af" opacity={0.35} /> : null}
      {mode === "wireframe" ? <Segments positions={lines} color="#8f7ff0" opacity={0.9} /> : <Segments positions={lines} color="#6d5fd8" opacity={0.55} />}
      <Balls result={result} cols={cols} wireframe={mode === "wireframe"} />
    </Canvas>
    </div>
  );
}
