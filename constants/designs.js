/** Controlled vocabularies used by the design data and its validation. */
export const DIFFICULTY_LEVELS = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

/**
 * Dot-grid layouts. "square" is a straight grid; "staggered" offsets
 * alternate rows; "diamond" narrows rows
 * towards top and bottom (e.g. 1-3-5-3-1); "none" is freehand.
 */
/** "white" = drawn in white only, like rice flour; "colour" = coloured powders or ink. */
export const PALETTES = ["white", "colour"];

export const GRID_TYPES = ["square", "staggered", "diamond", "none"];

/**
 * Licences we accept for artwork. Anything else must not be published.
 * "original" = drawn for this project by a contributor who has agreed to it.
 */
/** Licences artwork may carry. `url` is the licence text, when one exists. */
export const LICENSES = {
  original: { label: "Original work for Rangoli Atlas", url: null },
  "CC0-1.0": { label: "CC0 1.0 (public domain)", url: "https://creativecommons.org/publicdomain/zero/1.0/" },
  "CC-BY-4.0": { label: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
  "CC-BY-SA-4.0": { label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
};

export const ALLOWED_LICENSES = Object.keys(LICENSES);
