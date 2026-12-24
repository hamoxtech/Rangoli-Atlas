/**
 * Site-wide identity and copy. Single source of truth for metadata, the PWA
 * manifest, header and footer.
 */
export const SITE = {
  name: "Rangoli Atlas",
  shortName: "Rangoli Atlas",
  tagline: "Discover. Create. Celebrate.",
  // What the site is, in a few words (home page title, share card).
  descriptor: "Kolam & Rangoli Designs for Every Occasion",
  // Default meta description (kept under 160 characters).
  description:
    "Discover traditional Kolam and Rangoli designs, from simple daily dot patterns to colourful festival artwork. Explore, learn and celebrate Indian floor art.",
  // Full positioning, for the About page and documentation.
  summary:
    "Rangoli Atlas is a digital collection and discovery platform for traditional and contemporary Rangoli, Kolam, Pulli Kolam, Sikku Kolam, Kolangal, colourful Rangoli patterns and festival artwork. It helps people discover beautiful designs, learn traditional patterns, explore colour combinations and download designs for inspiration and practice.",
  locale: "en_IN",
  // BCP 47 language of all content (html lang, structured data). English
  // only for now; see SEO.md for adding Tamil pages with hreflang.
  language: "en-IN",
  // Search engine ownership checks (meta tags). Unset = no tag. The values
  // are the "content" codes Google Search Console and Bing Webmaster Tools
  // give for the HTML-tag method.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || null,
    bing: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || null,
  },
  // Takedown/contact address shown on the About page. Unset = not shown.
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null,
  // Set NEXT_PUBLIC_SITE_URL in Vercel once a domain is chosen. Used for
  // absolute URLs in metadata (Open Graph, canonical links).
  // Without it, Vercel builds fall back to the project's production domain
  // (set automatically by Vercel), and local builds to localhost.
  url:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  // Studio credit at the very bottom of the footer.
  builtBy: { name: "HAMOX", url: "https://hamox.in/", tagline: "Simple. Lovable. Complete." },
};

export const THEME_COLOR = "#f7f2e8";
