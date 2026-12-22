/**
 * Site-wide identity and copy. Single source of truth for metadata, the PWA
 * manifest, header and footer.
 */
export const SITE = {
  name: "Dot & Lines",
  shortName: "Dot & Lines",
  tagline: "A sketchbook of Rangoli and Kolam",
  description:
    "Discover Rangoli and Kolam designs, see the dot grid behind each one, and save or download the ones you want to draw.",
  locale: "en_IN",
  // Takedown/contact address shown on the About page. Unset = not shown.
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null,
  // Set NEXT_PUBLIC_SITE_URL in Vercel once a domain is chosen. Used for
  // absolute URLs in metadata (Open Graph, canonical links).
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
};

export const THEME_COLOR = "#f7f2e8";
