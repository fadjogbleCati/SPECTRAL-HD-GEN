import type { ReactNode } from "react";

/** Evidence levels of framework v2.0 (Figure F25). */
export type EvidenceLevel = "E1" | "E2" | "E3" | "E4";

export const EVIDENCE_LEVELS: Record<EvidenceLevel, { name: string; description: string }> = {
  E1: { name: "Established", description: "Established science or practice (e.g. Euclidean geometry, special relativity, CT imaging)." },
  E2: { name: "Emerging, demonstrated", description: "Demonstrated in research but not yet routine (e.g. TPMS scaffolds, perfusable bioprinting)." },
  E3: { name: "Research hypothesis", description: "A hypothesis this initiative sets out to test (e.g. compact higher-dimensional generators)." },
  E4: { name: "Speculative", description: "Speculative; not a research deliverable (e.g. physical extra-dimensional origin, warp metrics)." },
};

export function EvidenceBadge({ level, provisional = false, compact = false }: { level: EvidenceLevel; provisional?: boolean; compact?: boolean }) {
  const info = EVIDENCE_LEVELS[level];
  return (
    <span
      className={`iorl-badge iorl-badge-${level.toLowerCase()}${compact ? " is-compact" : ""}`}
      title={`${level} · ${info.name}: ${info.description}${provisional ? " (provisional)" : ""}`}
      data-testid="evidence-badge"
    >
      <strong>{level}</strong>
      {compact ? null : <span>{info.name}</span>}
      {provisional ? <em>provisional</em> : null}
    </span>
  );
}

export interface Caveat {
  level: EvidenceLevel;
  text: ReactNode;
}

/** States what the model is and is not evidence of. Every app shows one. */
export function CaveatPanel({ level, caveats, children }: { level: EvidenceLevel; caveats: readonly Caveat[]; children?: ReactNode }) {
  return (
    <section className="iorl-panel iorl-caveats" aria-label="Evidence and caveats">
      <h2>
        Evidence and caveats <EvidenceBadge level={level} />
      </h2>
      {children}
      <ul>
        {caveats.map((c, i) => (
          <li key={i}>
            <EvidenceBadge level={c.level} compact /> <span>{c.text}</span>
          </li>
        ))}
      </ul>
      <p className="iorl-hint">
        Resemblance is never evidence of origin. A parametric model that reproduces a pattern shows geometric compatibility only.
      </p>
    </section>
  );
}
