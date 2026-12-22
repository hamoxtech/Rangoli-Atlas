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

export const FOOTER_NAV = [
  { href: "/designs", label: "Explore designs" },
  { href: "/occasions", label: "Occasions" },
  { href: "/designs#search", label: "Search" },
  { href: "/favourites", label: "Saved designs" },
];

export const FOOTER_ABOUT_NAV = [{ href: "/about", label: "About & credits" }];
