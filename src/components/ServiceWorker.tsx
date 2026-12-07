"use client";

import { useEffect } from "react";

/** Registers /sw.js in production builds only, so `npm run dev` is never served stale files. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch((e) => console.error("SW registration failed", e));
  }, []);
  return null;
}
