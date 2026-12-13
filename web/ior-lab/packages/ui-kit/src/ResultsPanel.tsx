export interface ResultRow {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
  digits?: number;
  hint?: string;
}

export const formatValue = (v: number | string, digits = 4): string => {
  if (typeof v === "string") return v;
  if (!Number.isFinite(v)) return "—";
  if (v !== 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e5)) return v.toExponential(2);
  return v.toFixed(digits);
};

export function ResultsPanel({ title = "Results (real time)", rows }: { title?: string; rows: readonly ResultRow[] }) {
  return (
    <section className="iorl-panel iorl-results" aria-label={title}>
      <h2>{title}</h2>
      <dl>
        {rows.map((r) => (
          <div key={r.key} title={r.hint} data-testid={`result-${r.key}`}>
            <dt>{r.label}</dt>
            <dd>
              {formatValue(r.value, r.digits)}
              {r.unit ? <span className="iorl-unit"> {r.unit}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export const resultsToCsv = (rows: readonly ResultRow[]): [string[], (string | number)[][]] => [
  ["key", "label", "value", "unit"],
  rows.map((r) => [r.key, r.label, r.value, r.unit ?? ""]),
];
