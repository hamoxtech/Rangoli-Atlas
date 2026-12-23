"use client";

import dynamic from "next/dynamic";

// Split out so the event and Web Vitals code (and the web-vitals library) is
// only downloaded on sites that have analytics configured.
const AnalyticsEvents = dynamic(() => import("@/components/analytics/AnalyticsEvents"), { ssr: false });

export default function AnalyticsEventsLoader({ provider }) {
  return <AnalyticsEvents provider={provider} />;
}
