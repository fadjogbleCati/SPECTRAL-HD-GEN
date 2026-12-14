import { EvidenceBadge, type EvidenceLevel } from "@ior/ui-kit";
import { AppThumb } from "@/components/AppThumb";
import { Dashboard } from "@/components/Dashboard";
import { APPS, CATALOGUE_NOTE } from "@/lib/catalog";

export default function Home() {
  const thumbs = Object.fromEntries(APPS.map((a) => [a.id, <AppThumb key={a.id} id={a.id} />]));
  return (
    <>
      <section className="hero">
        <div>
          <h1>IOR-LAB</h1>
          <p>
            Twenty-one interactive scientific applications of the HD-GEN research initiative: higher-dimensional generative geometry for
            materials, additive manufacturing, biomedical engineering and energy. Every app computes in your browser and works offline.
            Each one states its evidence level, from established science (E1) to speculation (E4).
          </p>
        </div>
        <div className="legend" aria-label="Evidence levels">
          {(["E1", "E2", "E3", "E4"] as EvidenceLevel[]).map((l) => (
            <EvidenceBadge key={l} level={l} />
          ))}
        </div>
      </section>
      <Dashboard apps={APPS} thumbs={thumbs} />
      <p className="iorl-hint" style={{ marginTop: 16 }}>
        {CATALOGUE_NOTE}
      </p>
    </>
  );
}
