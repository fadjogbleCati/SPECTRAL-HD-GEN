/**
 * The observer's camera, shared by the 3D view (three.js) and the ground formation view (SVG), so both show
 * the same scene from the same place. Model coordinates (x, y, z) have z up; the camera orbits the origin at
 * viewing angle ε above the ground and azimuth α, exactly as Julia151Scene places the three.js camera.
 */
export const CAMERA_DISTANCE = 4.6;
export const CAMERA_FOV_DEG = 36;
/** Orthographic camera: the shorter side of the view spans 2.9 model units. */
export const ORTHO_SPAN = 2.9;
export const MAX_ELEVATION = 89.999;

export type CameraKind = "perspective" | "orthographic";

/** The 3D view's camera as it is right now (while dragging, orbiting, panning or zooming), in model coordinates. */
export interface LiveView {
  elevation: number;
  azimuth: number;
  target: [number, number, number];
  /** Perspective: distance from the target. */
  distance: number;
  /** Orthographic: model units across the shorter side of the view. */
  orthoSpan: number;
}

/**
 * Framing for an object centred at z = 0 above a field at groundZ: aim midway between them and step back as the
 * gap grows, so the object and its footprint stay in view together.
 */
export function framing(groundZ: number): { targetZ: number; distance: number; orthoSpan: number } {
  // A field through the object (|groundZ| ≤ 1.3, including the in-plane view at 0) keeps the original framing;
  // beyond that, field below or above the object, aim between them and step back.
  const gap = Math.max(0, Math.abs(groundZ) - 1.3);
  const scale = 1 + gap / 2.2;
  return { targetZ: Math.sign(groundZ) * Math.max(0, Math.abs(groundZ) / 2 - 0.65), distance: CAMERA_DISTANCE * scale, orthoSpan: ORTHO_SPAN * scale };
}
type V3 = [number, number, number];

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface ObserverCamera {
  kind: CameraKind;
  /** Camera position in model coordinates. */
  position: V3;
  right: V3;
  up: V3;
  forward: V3;
  /** Viewing angle actually used (clamped), degrees. */
  elevation: number;
}

export function observerCamera(
  elevationDeg: number,
  azimuthDeg: number,
  kind: CameraKind,
  target: V3 = [0, 0, 0],
  distance = CAMERA_DISTANCE,
): ObserverCamera {
  const elevation = Math.min(MAX_ELEVATION, Math.max(0, elevationDeg));
  const e = (elevation * Math.PI) / 180;
  const a = (azimuthDeg * Math.PI) / 180;
  // three.js position (sin a cos e, sin e, cos a cos e)·D with y up; model = (X, −Z, Y).
  const t: V3 = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
  const offset: V3 = [distance * t[0], -distance * t[2], distance * t[1]];
  const position: V3 = [target[0] + offset[0], target[1] + offset[1], target[2] + offset[2]];
  const forward = norm([-offset[0], -offset[1], -offset[2]]);
  const right = norm(cross(forward, [0, 0, 1]));
  const up = cross(right, forward);
  return { kind, position, right, up, forward, elevation };
}

/** Camera coordinates of a model point: [right, up, depth in front of the camera]. */
export function toCamera(cam: ObserverCamera, p: V3): V3 {
  const d: V3 = [p[0] - cam.position[0], p[1] - cam.position[1], p[2] - cam.position[2]];
  return [dot(d, cam.right), dot(d, cam.up), dot(d, cam.forward)];
}

/** Screen coordinates (y up). Perspective: tangent units (x/depth); orthographic: model units. Null behind the camera. */
export function toScreen(cam: ObserverCamera, p: V3, near = 0.05): [number, number] | null {
  const [x, y, z] = toCamera(cam, p);
  if (cam.kind === "orthographic") return [x, y];
  if (z < near) return null;
  return [x / z, y / z];
}

/** Half-width and half-height of the visible screen, matching the three.js cameras for a view of w × h pixels. */
export function screenHalfExtent(kind: CameraKind, w: number, h: number, orthoSpan = ORTHO_SPAN): [number, number] {
  const aspect = w > 0 && h > 0 ? w / h : 1;
  if (kind === "perspective") {
    const hh = Math.tan(((CAMERA_FOV_DEG / 2) * Math.PI) / 180);
    return [hh * aspect, hh];
  }
  const unitsPerPx = orthoSpan / Math.min(w || 1, h || 1);
  return [((w || 1) * unitsPerPx) / 2, ((h || 1) * unitsPerPx) / 2];
}

/** Clip a ground polygon (model coordinates, z = 0) to the part in front of the camera (Sutherland–Hodgman on the near plane). */
export function clipInFront(cam: ObserverCamera, poly: V3[], near = 0.06): V3[] {
  if (cam.kind === "orthographic") return poly;
  const depth = (p: V3) => toCamera(cam, p)[2] - near;
  const out: V3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = depth(a);
    const db = depth(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]);
    }
  }
  return out;
}
