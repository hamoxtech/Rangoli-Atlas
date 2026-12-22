/**
 * URL builders. Every link to a design goes through here, so the URL scheme
 * can change in one place (old /designs/<slug> URLs redirect, see
 * next.config.mjs).
 */
export const DESIGN_BASE_PATH = "/kolam";

export function designPath(slug) {
  return `${DESIGN_BASE_PATH}/${slug}`;
}

/** Pre-rendered 1200×630 PNG for link previews (scripts/generate-share-images.mjs). */
export function designShareImagePath(slug) {
  return `/og/designs/${slug}.png`;
}
