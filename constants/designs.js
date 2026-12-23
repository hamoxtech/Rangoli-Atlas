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
 * What a design depicts, independent of how it is drawn. Optional on a
 * design; powers collections such as Floral or Geometric designs.
 */
export const MOTIFS = [
  { id: "geometric", label: "Geometric" },
  { id: "floral", label: "Floral" },
  { id: "figurative", label: "Figurative" },
  { id: "lamp", label: "Lamps" },
  { id: "mandala", label: "Mandala" },
  { id: "peacock", label: "Peacocks" },
  { id: "paisley", label: "Paisley" },
  { id: "bird", label: "Birds" },
  { id: "animal", label: "Animals" },
];

/** Overall outline of a design. Optional; mainly useful for colour rangoli. */
export const SHAPES = [
  { id: "circular", label: "Circular" },
  { id: "square", label: "Square" },
  { id: "diamond", label: "Diamond" },
  { id: "hexagon", label: "Hexagon" },
  { id: "star", label: "Star" },
  { id: "border", label: "Border" },
  { id: "freeform", label: "Freeform" },
];

/**
 * How the artwork was made. Required on every design, so the site never
 * presents a generated or digital design as a photograph of a floor.
 */
export const ARTWORK_TYPES = [
  { id: "generated", label: "Generated from a construction rule" },
  { id: "digital-illustration", label: "Digital illustration" },
  { id: "photograph", label: "Photograph of a drawn design" },
  { id: "scan", label: "Scan of a drawing" },
];

/**
 * Dot arrangements of dot-grid kolams, from grid.type. Ner pulli: dots in
 * straight rows and columns. Idukku pulli: every other row shifted by half
 * a space, so dots sit in the gaps of the row above.
 */
export const DOT_ARRANGEMENTS = {
  square: { id: "ner-pulli", label: "Ner pulli", explanation: "dots in straight rows and columns" },
  diamond: { id: "ner-pulli", label: "Ner pulli", explanation: "dots in straight rows and columns, set out as a diamond" },
  staggered: { id: "idukku-pulli", label: "Idukku pulli", explanation: "every other row shifted by half a space" },
};

/** Regional traditions a design belongs to. Optional on a design. */
export const REGIONS = [
  { id: "tamil-nadu", label: "Tamil Nadu" },
  { id: "kerala", label: "Kerala" },
  { id: "karnataka", label: "Karnataka" },
  { id: "andhra-telangana", label: "Andhra Pradesh and Telangana" },
  { id: "maharashtra", label: "Maharashtra" },
  { id: "gujarat", label: "Gujarat" },
  { id: "bengal", label: "Bengal" },
  { id: "odisha", label: "Odisha" },
];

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
