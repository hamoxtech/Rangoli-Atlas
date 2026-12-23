/**
 * Optional analytics. Off unless both variables are set at build time:
 *
 *   NEXT_PUBLIC_ANALYTICS_PROVIDER = "plausible" | "ga4"
 *   NEXT_PUBLIC_ANALYTICS_ID       = site domain (Plausible) or G-XXXXXXX (GA4)
 *   NEXT_PUBLIC_ANALYTICS_SRC      = optional script URL (e.g. self-hosted Plausible)
 *
 * With nothing set, no analytics script or code is sent to visitors.
 */
const PROVIDERS = {
  plausible: { src: "https://plausible.io/js/script.js" },
  ga4: { src: "https://www.googletagmanager.com/gtag/js" },
};

const provider = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER?.trim().toLowerCase() || null;
const id = process.env.NEXT_PUBLIC_ANALYTICS_ID?.trim() || null;

export const ANALYTICS =
  provider && id && PROVIDERS[provider]
    ? { provider, id, src: process.env.NEXT_PUBLIC_ANALYTICS_SRC?.trim() || PROVIDERS[provider].src }
    : null;
