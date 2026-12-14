import createClient from "openapi-fetch";
import type { components, paths } from "./schema";

/**
 * Typed client for IorLab.Api, generated from contracts/openapi/iorlab-api.json (npm run api:client).
 * The API is optional: every app computes in the browser and works offline.
 */
export const API_BASE = process.env.NEXT_PUBLIC_IORLAB_API ?? "http://localhost:5180";

export const api = createClient<paths>({ baseUrl: API_BASE });

export type AppEntryDto = components["schemas"]["AppEntry"];
export type Julia151ResponseDto = components["schemas"]["Julia151Response"];

/** Resolve within `ms`, or reject; used so an unreachable API never blocks the UI. */
export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}
