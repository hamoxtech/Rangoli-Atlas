/**
 * Navigation. Every entry must point at a route that exists; do not add
 * links ahead of the pages they lead to.
 */
export const PRIMARY_NAV = [
  { href: "/designs", label: "Explore" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About" },
];

/** Icon links shown in the header on every screen size. */
export const UTILITY_NAV = {
  // Explore's search box focuses itself when opened at #search.
  search: { href: "/designs#search", label: "Search designs" },
  favourites: { href: "/favourites", label: "Saved designs" },
};

/**
 * Footer columns. Links name a style, collection or occasion by slug (the
 * footer leaves out any without a published page) or a fixed route.
 * `requires: "contactEmail"` links appear only when NEXT_PUBLIC_CONTACT_EMAIL is set.
 */
export const FOOTER_GROUPS = [
  {
    title: "Explore",
    links: [
      { href: "/designs", label: "All designs" },
      { category: "pulli-kolam" },
      { category: "sikku-kolam" },
      { category: "colour-rangoli" },
    ],
  },
  {
    title: "Collections",
    links: [
      { collection: "peacock", label: "Peacock" },
      { occasion: "pongal", label: "Pongal" },
      { collection: "floral", label: "Floral" },
      { occasion: "wedding", label: "Wedding" },
      { collection: "festival", label: "Festival" },
    ],
  },
  {
    title: "Learn & About",
    links: [
      { collection: "beginner", label: "Beginner designs" },
      { collection: "step-by-step", label: "Step-by-step guides" },
      { href: "/about", label: "About" },
      { href: "/submit", label: "Submit a design", requires: "contactEmail" },
      { href: "/about#contact", label: "Contact", requires: "contactEmail" },
    ],
  },
];

/** Small links in the footer's bottom row. */
export const FOOTER_LEGAL = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];
