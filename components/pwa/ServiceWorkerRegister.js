"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js in production only, so development never serves stale
 * pages from the cache. The site works the same without it (unsupported
 * browsers, private modes, failed registration). Renders nothing.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Once the worker controls the page it sees every request itself.
    const alreadyControlled = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        if (alreadyControlled) return;
        // This page loaded before the worker was in control; hand it the
        // page and its files so it opens offline as well.
        registration.active?.postMessage({
          type: "CACHE_CURRENT_PAGE",
          page: window.location.pathname + window.location.search,
          resources: performance.getEntriesByType("resource").map((entry) => entry.name),
        });
      })
      .catch((error) => console.error("Service worker registration failed:", error));
  }, []);

  return null;
}
