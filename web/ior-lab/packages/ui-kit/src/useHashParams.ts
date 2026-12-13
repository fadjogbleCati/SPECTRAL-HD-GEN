"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { decodeParams, encodeParams, type Params } from "./export";

/**
 * Parameter state that starts from the URL hash (shared links) and keeps the hash in step (debounced).
 * `allowed` can restrict string values, e.g. { mode: ["solid", "wireframe", "shadow"] }.
 */
export function useHashParams<T extends Params>(defaults: T, allowed: Partial<Record<keyof T, readonly string[]>> = {}) {
  const [params, setParams] = useState<T>(defaults);
  const loaded = useRef(false);
  const allowedRef = useRef(allowed);

  useEffect(() => {
    const decoded = decodeParams(window.location.hash, defaults);
    for (const [k, list] of Object.entries(allowedRef.current) as [keyof T, readonly string[]][]) {
      if (!list.includes(String(decoded[k]))) decoded[k] = defaults[k];
    }
    setParams(decoded);
    loaded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => {
      const url = `${window.location.pathname}${window.location.search}#${encodeParams(params)}`;
      window.history.replaceState(window.history.state, "", url);
    }, 250);
    return () => clearTimeout(t);
  }, [params]);

  const set = useCallback(<K extends keyof T>(key: K, value: T[K]) => setParams((p) => ({ ...p, [key]: value })), []);
  const patch = useCallback((values: Partial<T>) => setParams((p) => ({ ...p, ...values })), []);
  const reset = useCallback(() => setParams(defaults), [defaults]);
  const shareUrl = useCallback(
    () => `${window.location.origin}${window.location.pathname}#${encodeParams(params)}`,
    [params],
  );

  return { params, set, patch, reset, shareUrl };
}
