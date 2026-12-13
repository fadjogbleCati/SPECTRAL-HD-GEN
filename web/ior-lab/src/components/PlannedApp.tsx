import { AppShell, CaveatPanel, ControlGroup, type EvidenceLevel } from "@ior/ui-kit";
import { getApp, refsLine } from "@/lib/catalog";

/** The app-route template for an app that is specified but not yet built. Replaced by the app itself in its slice. */
export function PlannedApp({ id }: { id: string }) {
  const a = getApp(id);
  return (
    <AppShell
      id={a.id}
      title={a.title}
      domain={a.domain}
      level={a.evidenceLevel as EvidenceLevel}
      provisional={a.evidenceProvisional}
      refs={refsLine(a)}
      viewport={
        <div className="iorl-stage planned-stage" data-testid="planned-app">
          <div>
            <strong>Planned for stage {a.stage}</strong>
            This route is reserved for {a.id}. The interactive model is built in its own 2-day slice from the framework&apos;s equations
            {a.figures.length ? ` and figure${a.figures.length > 1 ? "s" : ""} ${a.figures.join(", ")}` : ""}.
          </div>
        </div>
      }
      controls={
        <ControlGroup title="Specification">
          <p className="iorl-hint">Framework reference: {a.frameworkRef}</p>
          <p className="iorl-hint">Experiment: {a.experimentId ?? "ID to be assigned by the owner"}</p>
          <p className="iorl-hint">Each app has parameter controls, reset, fullscreen, JSON/CSV/PNG/URL export, mathematics, real-time results and works offline.</p>
        </ControlGroup>
      }
    >
      <CaveatPanel
        level={a.evidenceLevel as EvidenceLevel}
        caveats={[{ level: a.evidenceLevel as EvidenceLevel, text: "Provisional evidence level from the catalogue; confirmed in this app's specification." }]}
      />
    </AppShell>
  );
}
