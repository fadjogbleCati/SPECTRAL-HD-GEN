"use client";
import katex from "katex";
import { useMemo, type ReactNode } from "react";
import { EvidenceBadge, type EvidenceLevel } from "./Evidence";

export interface Formula {
  label: string;
  tex: string;
  /** Evidence level of the claim the formula supports (E1 for established mathematics). */
  level?: EvidenceLevel;
  note?: ReactNode;
}

export function Tex({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = useMemo(() => katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: "ignore", output: "htmlAndMathml" }), [tex, display]);
  return <span className={display ? "iorl-tex-display" : "iorl-tex"} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function MathPanel({ title = "Mathematics", formulas }: { title?: string; formulas: readonly Formula[] }) {
  return (
    <section className="iorl-panel iorl-math" aria-label={title}>
      <h2>{title}</h2>
      <ol>
        {formulas.map((f) => (
          <li key={f.label}>
            <div className="iorl-math-head">
              <span>{f.label}</span>
              {f.level ? <EvidenceBadge level={f.level} compact /> : null}
            </div>
            <Tex tex={f.tex} display />
            {f.note ? <p className="iorl-hint">{f.note}</p> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
