import type { ReactNode } from "react";
import { EvidenceBadge, type EvidenceLevel } from "./Evidence";

export interface AppShellProps {
  id: string;
  title: string;
  domain: string;
  level: EvidenceLevel;
  provisional?: boolean;
  refs?: string;
  backHref?: string;
  /** The viewport (canvas) with its toolbar. */
  viewport: ReactNode;
  /** The parameter controls. */
  controls: ReactNode;
  /** Results, math, explanation and caveats, below the viewport. */
  children?: ReactNode;
}

/** The standard IOR-LAB app layout: header, viewport + controls, then results, math and caveats. */
export function AppShell({ id, title, domain, level, provisional, refs, backHref = "/", viewport, controls, children }: AppShellProps) {
  return (
    <div className="iorl-app">
      <header className="iorl-app-header">
        <a href={backHref} className="iorl-back">
          ← IOR-LAB
        </a>
        <div className="iorl-app-title">
          <span className="iorl-app-id">{id}</span>
          <h1>{title}</h1>
          <span className="iorl-app-domain">{domain}</span>
        </div>
        <div className="iorl-app-meta">
          <EvidenceBadge level={level} provisional={provisional} />
          {refs ? <span className="iorl-hint">{refs}</span> : null}
        </div>
      </header>
      <div className="iorl-app-main">
        <div className="iorl-app-viewport">{viewport}</div>
        <aside className="iorl-app-controls" aria-label="Parameters">
          {controls}
        </aside>
      </div>
      <div className="iorl-app-body">{children}</div>
    </div>
  );
}
