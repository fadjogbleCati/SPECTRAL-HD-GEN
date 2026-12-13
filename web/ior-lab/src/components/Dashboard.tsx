"use client";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { EvidenceBadge } from "@ior/ui-kit";
import type { AppInfo } from "@/lib/catalog";

type Filter = "all" | "available" | "A1" | "A2" | "A3";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All 21" },
  { id: "available", label: "Available" },
  { id: "A1", label: "Geometry (A1)" },
  { id: "A2", label: "Engineering (A2)" },
  { id: "A3", label: "Physics, energy, mobility (A3)" },
];

export function Dashboard({ apps, thumbs }: { apps: readonly AppInfo[]; thumbs: Record<string, ReactNode> }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = useMemo(
    () => apps.filter((a) => filter === "all" || (filter === "available" ? a.status === "available" : a.stage === filter)),
    [apps, filter],
  );
  return (
    <>
      <div className="filters" role="group" aria-label="Filter apps">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      <ul className="tiles" data-testid="app-tiles">
        {shown.map((a) => (
          <li key={a.id}>
            <Link href={a.route} className="tile" data-testid={`tile-${a.id}`}>
              <div className="tile-thumb">{thumbs[a.id]}</div>
              <div className="tile-head">
                <span className="tile-id">{a.id}</span>
                <EvidenceBadge level={a.evidenceLevel} provisional={a.evidenceProvisional} compact />
              </div>
              <h2>{a.title}</h2>
              <span className="tile-domain">{a.domain}</span>
              <div className="tile-foot">
                <span>{a.figures.length ? a.figures.join(", ") : a.frameworkRef}</span>
                <span className={`chip ${a.status}`}>{a.status === "available" ? "Available" : `Planned · ${a.stage}`}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
