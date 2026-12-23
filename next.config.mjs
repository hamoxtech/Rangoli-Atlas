/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    agentFeedback: true,
  },
  // Cache Components: routes are prerendered to static HTML unless they read
  // request-time data. Everything in this app is built from static JSON, so
  // pages are fully static.
  cacheComponents: true,
  // Raster artwork, if added, is served as AVIF where supported, else WebP.
  images: { formats: ["image/avif", "image/webp"] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // Design pages moved from /designs/<slug> to /kolam/<slug>. /designs
      // itself (Explore) is unaffected: :slug needs a path segment.
      { source: "/designs/:slug", destination: "/kolam/:slug", permanent: true },
      // Someone trimming a design URL back to /kolam lands on Explore.
      { source: "/kolam", destination: "/designs", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        // Baseline security headers (Next.js PWA guide).
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // The service worker must never be served stale, or updates stall.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
