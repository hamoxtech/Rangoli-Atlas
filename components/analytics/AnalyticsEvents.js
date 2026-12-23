"use client";

import { useReportWebVitals } from "next/web-vitals";
import { useEffect } from "react";

/** Sends one event to whichever provider is loaded. */
function send(provider, name, props) {
  if (provider === "plausible") window.plausible?.(name, { props });
  if (provider === "ga4") window.gtag?.("event", name, props);
}

/**
 * Only mounted when analytics is configured.
 * - Clicks on elements with data-track="event_name" (plus optional
 *   data-track-design) are reported, so components need no analytics code.
 * - Core Web Vitals (LCP, CLS, INP…) from real visits are reported, which is
 *   the only way to see field INP.
 */
export default function AnalyticsEvents({ provider }) {
  useEffect(() => {
    function onClick(event) {
      const target = event.target.closest?.("[data-track]");
      if (!target) return;
      const props = target.dataset.trackDesign ? { design: target.dataset.trackDesign } : {};
      send(provider, target.dataset.track, props);
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [provider]);

  useReportWebVitals((metric) => {
    send(provider, "web_vitals", {
      metric: metric.name,
      value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
      rating: metric.rating,
    });
  });

  return null;
}
