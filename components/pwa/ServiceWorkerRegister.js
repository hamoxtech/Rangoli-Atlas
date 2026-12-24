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
      .then(async (registration) => {
        if (alreadyControlled) return;
        // Resource timing only lists files that have finished loading, so
        // wait for the page's load event (artwork can still be arriving when
        // the worker is ready, e.g. while the image optimiser warms up).
        if (document.readyState !== "complete") {
          await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
        }
        // This page loaded before the worker was in control; hand it the
        // page and its files so it opens offline as well. Images are listed
        // directly too, in case one was still loading.
        const resources = new Set([
          ...performance.getEntriesByType("resource").map((entry) => entry.name),
          ...[...document.images].map((image) => image.currentSrc).filter(Boolean),
        ]);
        registration.active?.postMessage({
          type: "CACHE_CURRENT_PAGE",
          page: window.location.pathname + window.location.search,
          resources: [...resources],
        });
      })
      .catch((error) => console.error("Service worker registration failed:", error));
  }, []);

  return null;
}
