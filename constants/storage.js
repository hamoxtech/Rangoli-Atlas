/** localStorage keys. Versioned so the shape can change without clashes. */
export const STORAGE_KEYS = {
  favourites: "rangoli-atlas:favourites:v1",
  // Days marked completed, per series: { [collectionSlug]: [designSlug, …] }.
  progress: "rangoli-atlas:progress:v1",
  // Install card: { dismissedAt?: ms, installed?: true }.
  installPrompt: "rangoli-atlas:install-prompt:v1",
};

/** sessionStorage keys (this visit only). */
export const SESSION_KEYS = {
  // Pages seen this visit, for the install card: { start: ms, pages: [path…] }.
  visit: "rangoli-atlas:visit:v1",
};

/**
 * Keys used before the rename to Rangoli Atlas. Saved designs found under
 * one of these are moved to the current key once, so nobody loses them.
 */
export const LEGACY_STORAGE_KEYS = {
  favourites: ["dot-and-lines:favourites:v1"],
};
