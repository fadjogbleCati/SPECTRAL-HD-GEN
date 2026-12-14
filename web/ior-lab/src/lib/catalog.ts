import type { Metadata } from "next";
import type { EvidenceLevel } from "@ior/ui-kit";
import catalogue from "@/generated/apps.json";

/** One app of the IOR-LAB suite (contracts/catalog/apps.json; the same file the API serves). */
export interface AppInfo {
  id: string;
  slug: string;
  title: string;
  domain: string;
  figures: string[];
  experimentId: string | null;
  frameworkRef: string;
  evidenceLevel: EvidenceLevel;
  evidenceProvisional: boolean;
  status: "available" | "planned";
  stage: string;
  route: string;
}

export const APPS: readonly AppInfo[] = catalogue.apps as AppInfo[];
export const CATALOGUE_NOTE: string = catalogue.note;

export function getApp(id: string): AppInfo {
  const app = APPS.find((a) => a.id === id);
  if (!app) throw new Error(`Unknown app ${id}`);
  return app;
}

export function appMetadata(id: string): Metadata {
  const a = getApp(id);
  return {
    title: `${a.id} · ${a.title}`,
    description: `${a.title} (${a.domain}). IOR-LAB interactive model, HD-GEN framework v2.0 ${a.frameworkRef}. Evidence level ${a.evidenceLevel}.`,
  };
}

export const refsLine = (a: AppInfo): string =>
  [a.figures.length ? a.figures.join(", ") : null, a.experimentId ?? "experiment ID to assign", a.frameworkRef].filter(Boolean).join(" · ");
