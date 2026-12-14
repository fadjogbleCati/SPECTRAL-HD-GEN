"use client";
import { useEffect } from "react";

/** Registers the offline service worker (public/sw.js, generated at build). Production only. */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((e) => console.warn("Service worker not registered", e));
  }, []);
  return null;
}
