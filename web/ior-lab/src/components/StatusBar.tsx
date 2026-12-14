"use client";
import { useEffect, useState } from "react";
import { api, API_BASE, withTimeout } from "@/lib/api/client";

type ApiState = "checking" | "online" | "unreachable";

/** Network, service-worker and API state. The site works with all three off. */
export function StatusBar() {
  const [online, setOnline] = useState(true);
  const [sw, setSw] = useState<"none" | "installing" | "ready">("none");
  const [apiState, setApiState] = useState<ApiState>("checking");

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    if ("serviceWorker" in navigator) {
      if (navigator.serviceWorker.controller) setSw("ready");
      navigator.serviceWorker.ready.then(() => setSw("ready")).catch(() => undefined);
      navigator.serviceWorker.addEventListener("controllerchange", () => setSw("ready"));
    }
    let alive = true;
    const ping = async () => {
      try {
        const { data } = await withTimeout(api.GET("/health"), 2500);
        if (alive) setApiState(data?.status === "ok" ? "online" : "unreachable");
      } catch {
        if (alive) setApiState("unreachable");
      }
    };
    ping();
    const t = setInterval(ping, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <div className="status" data-testid="status-bar">
      <span>
        <i className={`dot ${online ? "ok" : "warn"}`} /> {online ? "Online" : "Offline"}
      </span>
      <span title="All apps compute in the browser with the TypeScript kernel">
        <i className="dot ok" /> Browser kernel
      </span>
      <span title="Service worker: caches every app route for offline use" data-testid="sw-state">
        <i className={`dot ${sw === "ready" ? "ok" : "warn"}`} /> {sw === "ready" ? "Offline-ready" : "Offline cache not active (dev mode or first visit)"}
      </span>
      <span title={API_BASE}>
        <i className={`dot ${apiState === "online" ? "ok" : apiState === "checking" ? "" : "off"}`} /> IOR-LAB API:{" "}
        {apiState === "online" ? "online" : apiState === "checking" ? "checking…" : "not reachable (optional)"}
      </span>
    </div>
  );
}
