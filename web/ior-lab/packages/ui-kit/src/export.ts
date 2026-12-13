/** Export helpers: JSON, CSV, PNG and URL. All local; nothing is sent anywhere. */

export type ParamValue = number | string | boolean;
export type Params = Record<string, ParamValue>;

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const downloadText = (text: string, filename: string, type = "text/plain"): void =>
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename);

export function downloadJson(data: unknown, filename: string): void {
  downloadText(JSON.stringify(data, null, 2) + "\n", filename, "application/json");
}

const csvCell = (v: unknown): string => {
  const s = v === null || v === undefined ? "" : typeof v === "number" ? String(v) : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** RFC 4180 CSV from a header and rows. */
export function toCsv(header: readonly string[], rows: readonly (readonly unknown[])[]): string {
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** Save the first canvas inside `root` as PNG. The WebGL context needs preserveDrawingBuffer: true. */
export function exportCanvasPng(root: HTMLElement | null, filename: string): boolean {
  const canvas = root?.querySelector("canvas");
  if (!canvas) return false;
  canvas.toBlob((blob) => blob && downloadBlob(blob, filename), "image/png");
  return true;
}

/** Encode model parameters for a URL hash. Only model parameters, never personal data. */
export function encodeParams(params: Params): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) q.set(k, typeof v === "number" ? String(+v.toFixed(6)) : String(v));
  return q.toString();
}

/** Decode a URL hash against defaults: unknown keys are ignored, values are coerced to the default's type. */
export function decodeParams<T extends Params>(hash: string, defaults: T): T {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const out: Params = { ...defaults };
  for (const [k, d] of Object.entries(defaults)) {
    const raw = q.get(k);
    if (raw === null) continue;
    if (typeof d === "number") {
      const n = Number(raw);
      if (Number.isFinite(n)) out[k] = n;
    } else if (typeof d === "boolean") {
      out[k] = raw === "true" || raw === "1";
    } else {
      out[k] = raw;
    }
  }
  return out as T;
}
