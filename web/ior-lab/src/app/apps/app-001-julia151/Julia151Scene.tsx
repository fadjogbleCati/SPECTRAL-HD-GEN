"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Julia151Result } from "@ior/hdgen-kernel";
import { CAMERA_DISTANCE, CAMERA_FOV_DEG, MAX_ELEVATION, ORTHO_SPAN } from "./camera";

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
  onView: (elevation: number, azimuth: number) => void;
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

/** The orthographic projection of every ball onto the ground plane z = 0: the ground formation C = P_xy(H). */
function GroundShadows({ result }: { result: Julia151Result }) {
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
      m.compose(p.set(pt[0], 0.002, -pt[1]), q, s.set(r, r, 1));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, result.points3.length]} frustumCulled={false}>
      <circleGeometry args={[1, 40]} />
      <meshBasicMaterial color="#5b6f9b" transparent opacity={0.45} depthWrite={false} side={THREE.DoubleSide} />
    </instancedMesh>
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

function dropLinePositions(result: Julia151Result): Float32Array {
  const out: number[] = [];
  result.points3.forEach((p) => out.push(p[0], p[2], -p[1], p[0], 0, -p[1]));
  return new Float32Array(out);
}

function CameraRig({ elevation, azimuth }: { elevation: number; azimuth: number }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const e = THREE.MathUtils.degToRad(Math.min(MAX_ELEVATION, Math.max(0, elevation)));
    const a = THREE.MathUtils.degToRad(azimuth);
    const d = camera instanceof THREE.OrthographicCamera ? 10 : DISTANCE;
    camera.position.set(d * Math.cos(e) * Math.sin(a), d * Math.sin(e), d * Math.cos(e) * Math.cos(a));
    camera.lookAt(0, 0, 0);
    if (controls) {
      controls.target.set(0, 0, 0);
      controls.update();
    }
    invalidate();
  }, [camera, controls, elevation, azimuth, invalidate]);
  return null;
}

function OrthoCamera() {
  const size = useThree((s) => s.size);
  return <OrthographicCamera makeDefault zoom={Math.min(size.width, size.height) / ORTHO_SPAN} near={0.01} far={100} position={[0, 10, 0]} />;
}

export default function Julia151Scene(props: SceneProps) {
  const { result, mode, colour, elevation, azimuth, camera, grid, dropLines, onView } = props;
  const cols = useMemo(() => colours(result, colour), [result, colour]);
  const lines = useMemo(() => sequenceLines(result), [result]);
  const drops = useMemo(() => dropLinePositions(result), [result]);

  return (
    <div className="iorl-canvas" data-testid="julia-canvas">
    <Canvas
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      dpr={[1, 2]}
      frameloop="demand"
      aria-label="Julia-151 three-dimensional view"
    >
      <color attach="background" args={["#0a1122"]} />
      {camera === "orthographic" ? <OrthoCamera key="o" /> : <PerspectiveCamera key="p" makeDefault fov={CAMERA_FOV_DEG} near={0.01} far={100} position={[0, DISTANCE, 0]} />}
      <OrbitControls
        key={camera}
        makeDefault
        enablePan={false}
        minPolarAngle={0}
        maxPolarAngle={Math.PI / 2}
        minDistance={1.5}
        maxDistance={12}
        onEnd={(e) => {
          const c = e?.target as OrbitControlsImpl | undefined;
          if (!c) return;
          onView(+(90 - THREE.MathUtils.radToDeg(c.getPolarAngle())).toFixed(1), +THREE.MathUtils.radToDeg(c.getAzimuthalAngle()).toFixed(1));
        }}
      />
      <CameraRig elevation={elevation} azimuth={azimuth} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#9bd7ff", "#0a1122", 0.6]} />
      <directionalLight position={[3, 6, 4]} intensity={1.7} />
      {grid ? <gridHelper args={[2.8, 14, "#2c3d63", "#1b2740"]} /> : null}
      {mode === "shadow" ? <GroundShadows result={result} /> : null}
      {dropLines ? <Segments positions={drops} color="#9aa3af" opacity={0.35} /> : null}
      {mode === "wireframe" ? <Segments positions={lines} color="#8f7ff0" opacity={0.9} /> : <Segments positions={lines} color="#6d5fd8" opacity={0.55} />}
      <Balls result={result} cols={cols} wireframe={mode === "wireframe"} />
    </Canvas>
    </div>
  );
}
