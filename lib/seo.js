/**
 * Search and social text for design pages. Pure so uniqueness and length can
 * be tested across the whole catalogue.
 */
export const META_DESCRIPTION_MAX = 160;

/** Shortens at a word boundary, adding an ellipsis only when it had to cut. */
export function clip(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,.;:·—-]+$/, "")}…`;
}

function gridPhrase(design) {
  const { grid } = design;
  if (!grid) return null;
  return grid.size ? `${grid.size}-dot grid, ${grid.dots} dots` : `${grid.dots} dots`;
}

/** "25-dot single line: Sikku Kolam design" (the layout adds the site name). */
export function designTitle(design, categoryName) {
  return `${design.title}: ${categoryName} design`;
}

/**
 * Leads with the facts people search for (style, dots, level), then the
 * design's own description, clipped to fit a search result. A design in a
 * day-by-day series starts with its place in it ("Day 8 of 30 Days of
 * Margazhi."), pass `series` as [{ unit, day, name }].
 */
export function designDescription(design, categoryName, difficultyLabel, series = []) {
  const place = series.map((item) => `${item.unit} ${item.day} of ${item.name}. `).join("");
  const facts = [categoryName, gridPhrase(design), difficultyLabel.toLowerCase()].filter(Boolean).join(", ");
  return clip(`${place}${facts}. ${design.description}`, META_DESCRIPTION_MAX);
}
