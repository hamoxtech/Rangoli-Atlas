import Script from "next/script";
import AnalyticsEventsLoader from "@/components/analytics/AnalyticsEventsLoader";
import { ANALYTICS } from "@/constants/analytics";

/**
 * Loads the configured analytics provider, after the page is interactive so
 * it never delays content. Renders nothing (and ships no code) when
 * analytics is not configured. See constants/analytics.js.
 */
export default function Analytics() {
  if (!ANALYTICS) return null;
  const { provider, id, src } = ANALYTICS;

  return (
    <>
      {provider === "plausible" && <Script src={src} data-domain={id} strategy="afterInteractive" />}
      {provider === "ga4" && (
        <>
          <Script src={`${src}?id=${encodeURIComponent(id)}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(id)});`}
          </Script>
        </>
      )}
      <AnalyticsEventsLoader provider={provider} />
    </>
  );
}
