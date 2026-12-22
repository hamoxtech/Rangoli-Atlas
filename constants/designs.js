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
export const GRID_TYPES = ["square", "staggered", "diamond", "none"];

/**
 * Licences we accept for artwork. Anything else must not be published.
 * "original" = drawn for this project by a contributor who has agreed to it.
 */
export const ALLOWED_LICENSES = ["original", "CC0-1.0", "CC-BY-4.0", "CC-BY-SA-4.0"];
