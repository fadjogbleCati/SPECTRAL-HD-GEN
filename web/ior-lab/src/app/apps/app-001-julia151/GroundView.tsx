import type { Julia151Result } from "@ior/hdgen-kernel";

/**
 * What a 3D observer finds on the field: the 4D object, after its rotations, projected onto the ground plane
 * P_xy(R·H), drawn as a crop formation seen from above. Each element leaves a flattened disc of its radius.
 * Exact projection of the model; not a photograph or survey of the real formation.
 */
export function GroundView({ result, xw }: { result: Julia151Result; xw: number }) {
  let need = 1.3;
  result.points3.forEach((p, i) => (need = Math.max(need, Math.abs(p[0]) + result.radii3[i], Math.abs(p[1]) + result.radii3[i])));
  const e = +(need * 1.06).toFixed(3);
  const tram = [-0.62, -0.56, 0.48, 0.54].map((x) => x * e);
  return (
    <>
    <svg
      className="ground-svg"
      viewBox={`${-e} ${-e} ${2 * e} ${2 * e}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Ground formation: the projection of the 4D object onto the field, as seen from above"
      data-testid="ground-view"
    >
      <defs>
        <pattern id="crop-field" width="0.03" height="0.03" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
          <rect width="0.03" height="0.03" fill="#8a7a3c" />
          <line x1="0.008" y1="0" x2="0.008" y2="0.03" stroke="#7b6c33" strokeWidth="0.008" />
          <line x1="0.022" y1="0" x2="0.022" y2="0.03" stroke="#97884a" strokeWidth="0.004" />
        </pattern>
      </defs>
      <rect x={-e * 2} y={-e * 2} width={e * 4} height={e * 4} fill="url(#crop-field)" />
      {tram.map((x, k) => (
        <line key={k} x1={x} y1={-e * 2} x2={x + 0.25 * e} y2={e * 2} stroke="#6f6230" strokeWidth={0.012} opacity={0.7} />
      ))}
      {/* Outline pass under the fill pass: overlapping discs merge into one flattened area, as on a field. */}
      <g transform="scale(1,-1)">
        {result.points3.map((p, i) => (
          <circle key={`o${i}`} cx={p[0]} cy={p[1]} r={result.radii3[i] + 0.006} fill="#a8924f" />
        ))}
        {result.points3.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={result.radii3[i]} fill="#e8d69c" />
        ))}
      </g>
    </svg>
    <div className="iorl-overlay ground-caption" style={{ left: 12, top: 10 }}>
      <strong>Ground formation</strong> · what a 3D observer sees on the field
      <br />P<sub>xy</sub> of the rotated 4D object{xw !== 0 ? ` · XW ${xw.toFixed(0)}°` : ""}
    </div>
    </>
  );
}
