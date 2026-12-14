import { julia151 } from "@ior/hdgen-kernel";

/** Small static previews for the dashboard, computed at build time by the kernel. */
export function AppThumb({ id }: { id: string }) {
  if (id === "APP-001") {
    const r = julia151();
    return (
      <svg viewBox="-1.3 -1.3 2.6 2.6" role="img" aria-label="Julia-151 projection preview">
        <g transform="scale(1,-1)">
          {r.points3.map((p, i) => (
            <circle key={i} cx={p[0].toFixed(4)} cy={p[1].toFixed(4)} r={(r.radii3[i] * (r.sequence[i] > 1 ? 1.4 : 1)).toFixed(4)} fill={r.sequence[i] > 1 ? "#9b87f5" : "#4fc3e8"} opacity={0.9} />
          ))}
        </g>
      </svg>
    );
  }
  return (
    <span className="glyph" aria-hidden>
      {id.slice(4)}
    </span>
  );
}
