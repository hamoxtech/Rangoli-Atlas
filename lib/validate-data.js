// Relative imports (not "@/"), so Node scripts can run the same checks:
// scripts/validate-content.mjs also checks the files on disk.
import { ALLOWED_LICENSES, DIFFICULTY_LEVELS, GRID_TYPES, MOTIFS, PALETTES, REGIONS, SHAPES } from "../constants/designs.js";
import { ARTWORK_DIR, imageFormat } from "./artwork.js";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DIFFICULTIES = DIFFICULTY_LEVELS.map((level) => level.id);
const MOTIF_IDS = MOTIFS.map((motif) => motif.id);
const REGION_IDS = REGIONS.map((region) => region.id);
const SHAPE_IDS = SHAPES.map((shape) => shape.id);
const HEX_COLOUR = /^#[0-9a-f]{6}$/i;
const MAX_TAGS = 12;
const MAX_COLOURS = 12;

/** Every field a design may have; anything else is almost always a typo. */
export const DESIGN_FIELDS = new Set([
  "slug", "title", "category", "occasions", "tags", "difficulty", "grid", "loops",
  "artwork", "thumbnail", "download", "description", "credit", "addedOn", "featured",
  "palette", "colours", "shape", "motifs", "regions", "drawingTime",
]);
const GRID_FIELDS = new Set(["type", "size", "rows", "columns", "dots", "layout"]);
const isPositiveInt = (value) => Number.isInteger(value) && value > 0;

/**
 * An artwork file of a design: a supported format, in /artwork/designs/,
 * named after the design (descriptive file names help image search, and
 * make every file traceable to its record).
 */
function checkArtworkFile(file, at, slug, errors, { alt = false } = {}) {
  if (!file || typeof file.src !== "string") return errors.push(`${at}.src is required`);
  if (!imageFormat(file.src)) errors.push(`${at}.src: unsupported format (svg, png, jpg, webp or avif)`);
  if (!file.src.startsWith(ARTWORK_DIR) || !file.src.slice(ARTWORK_DIR.length).startsWith(slug)) {
    errors.push(`${at}.src must be ${ARTWORK_DIR}${slug}… (file names start with the design slug)`);
  }
  if (!(isPositiveInt(file.width) && isPositiveInt(file.height))) errors.push(`${at}: width and height (pixels) are required`);
  if (alt && !file.alt?.trim()) errors.push(`${at}.alt is required (describe what the design looks like)`);
}
const RULE_KEYS = ["difficulty", "category", "palette", "motif", "region", "occasionKind"];

function assertUniqueSlugs(items, label, errors) {
  const seen = new Set();
  for (const item of items) {
    if (!SLUG_PATTERN.test(item.slug ?? "")) errors.push(`${label}: invalid slug "${item.slug}"`);
    if (seen.has(item.slug)) errors.push(`${label}: duplicate slug "${item.slug}"`);
    seen.add(item.slug);
  }
  return seen;
}

/** An image is either a design reference ({ design }) or a file ({ src, alt }). */
function checkImage(image, at, designSlugs, errors) {
  if (!image) return errors.push(`${at}: image is required`);
  if (image.design) {
    if (!designSlugs.has(image.design)) errors.push(`${at}: unknown design "${image.design}"`);
    return;
  }
  if (!image.src?.startsWith("/artwork/")) errors.push(`${at}: image.src must be under /artwork/`);
  if (!image.alt) errors.push(`${at}: image.alt is required`);
}

/**
 * Checks the shape and cross-references of all content. Runs once when
 * lib/data.js is first imported, i.e. during `next build`, so bad data fails
 * the build instead of shipping a broken page.
 */
const OCCASION_KINDS = ["daily", "festival", "season", "ceremony"];
const MATCH_KEYS = ["category", "difficulty", "palette", "gridSize", "occasionKind", "gridSizeOther"];

function checkExplore(explore, { categorySlugs, errors }) {
  if (!(Number.isInteger(explore.pageSize) && explore.pageSize > 0)) errors.push("explore.pageSize must be a positive integer");
  const groupIds = new Set();
  for (const group of explore.filters) {
    const at = `explore.filters["${group.id}"]`;
    if (groupIds.has(group.id)) errors.push(`${at}: duplicate group`);
    if (["q", "sort", "page"].includes(group.id)) errors.push(`${at}: id clashes with a URL parameter`);
    groupIds.add(group.id);
    const optionIds = new Set();
    for (const option of group.options) {
      if (optionIds.has(option.id) || option.id.includes(",")) errors.push(`${at}: bad or duplicate option "${option.id}"`);
      optionIds.add(option.id);
      const keys = Object.keys(option.match ?? {});
      if (keys.length !== 1 || !MATCH_KEYS.includes(keys[0])) {
        errors.push(`${at}.${option.id}: match needs exactly one of ${MATCH_KEYS.join(", ")}`);
        continue;
      }
      const { category, difficulty, palette, occasionKind } = option.match;
      if (category !== undefined && !categorySlugs.has(category)) errors.push(`${at}.${option.id}: unknown category "${category}"`);
      if (difficulty !== undefined && !DIFFICULTIES.includes(difficulty)) errors.push(`${at}.${option.id}: unknown difficulty`);
      if (palette !== undefined && !PALETTES.includes(palette)) errors.push(`${at}.${option.id}: unknown palette`);
      if (occasionKind !== undefined && !OCCASION_KINDS.includes(occasionKind)) errors.push(`${at}.${option.id}: unknown occasion kind`);
    }
  }
  if (!explore.sorts.some((sort) => sort.id === "recommended")) errors.push("explore.sorts must include \"recommended\"");
}

const GUIDE_IMAGE = (src, slug) =>
  typeof src === "string" && src.startsWith(`/artwork/guides/${slug}/`) && Boolean(imageFormat(src));

/**
 * Dot grids and step-by-step guides. A guide is only allowed for a design
 * whose structure is known (it has a dot grid); guides for freehand work
 * would be invented.
 */
function checkGuides(guides, designs, errors) {
  const bySlug = new Map(designs.map((design) => [design.slug, design]));
  for (const [slug, guide] of Object.entries(guides)) {
    const at = `guides["${slug}"]`;
    const design = bySlug.get(slug);
    if (!design) {
      errors.push(`${at}: unknown design`);
      continue;
    }
    if (!design.grid) errors.push(`${at}: a guide needs a design with a known dot grid`);
    if (!["generated", "artist"].includes(guide.source)) errors.push(`${at}: source must be "generated" or "artist"`);
    const images = [];
    if (guide.dotGrid) images.push([guide.dotGrid, "dotGrid"]);
    if (!Array.isArray(guide.steps) || guide.steps.length === 0) errors.push(`${at}: steps must be a non-empty list`);
    (guide.steps ?? []).forEach((step, index) => {
      if (!step.title || !step.body) errors.push(`${at}.steps[${index}]: title and body are required`);
      if (step.image) images.push([step.image, `steps[${index}].image`]);
    });
    for (const [image, where] of images) {
      if (!GUIDE_IMAGE(image.src, slug)) errors.push(`${at}.${where}: src must be an image under /artwork/guides/${slug}/`);
      if (!(image.width > 0 && image.height > 0) || !image.alt) errors.push(`${at}.${where}: width, height and alt are required`);
    }
  }
}

export function validateContent({ families, categories, occasions, designs, collections, home, explore, guides = {} }) {
  const errors = [];

  const familySlugs = assertUniqueSlugs(families, "families", errors);
  const categorySlugs = assertUniqueSlugs(categories, "categories", errors);
  const occasionSlugs = assertUniqueSlugs(occasions, "occasions", errors);
  const designSlugs = assertUniqueSlugs(designs, "designs", errors);
  const titles = new Set();
  for (const design of designs) {
    // Titles become page titles, which must be unique for search.
    if (titles.has(design.title)) errors.push(`designs["${design.slug}"]: duplicate title "${design.title}"`);
    titles.add(design.title);
  }
  for (const occasion of occasions) {
    if (!OCCASION_KINDS.includes(occasion.kind)) errors.push(`occasions["${occasion.slug}"]: kind must be one of ${OCCASION_KINDS.join(", ")}`);
  }
  assertUniqueSlugs(collections, "collections", errors);

  for (const category of categories) {
    const at = `categories["${category.slug}"]`;
    if (!familySlugs.has(category.family)) errors.push(`${at}: unknown family "${category.family}"`);
    for (const field of ["name", "summary", "description"]) {
      if (!category[field]?.trim()) errors.push(`${at}: ${field} is required`);
    }
    // Optional: without one, the style uses its first design's artwork.
    if (category.image !== undefined) checkImage(category.image, at, designSlugs, errors);
  }

  const artworkOwners = new Map();
  for (const design of designs) {
    const at = `designs["${design.slug}"]`;

    for (const key of Object.keys(design)) {
      if (!DESIGN_FIELDS.has(key)) errors.push(`${at}: unknown field "${key}" (see data/README.md)`);
    }

    // Required text.
    if (!design.title?.trim()) errors.push(`${at}: title is required`);
    if (!design.description?.trim()) errors.push(`${at}: description is required`);

    // References.
    if (!categorySlugs.has(design.category)) errors.push(`${at}: unknown category "${design.category}"`);
    if (!Array.isArray(design.occasions)) errors.push(`${at}: occasions must be a list (may be empty)`);
    for (const occasion of design.occasions ?? []) {
      if (!occasionSlugs.has(occasion)) errors.push(`${at}: unknown occasion "${occasion}"`);
    }

    // Controlled vocabularies.
    if (!DIFFICULTIES.includes(design.difficulty)) errors.push(`${at}: difficulty must be one of ${DIFFICULTIES.join(", ")}`);
    if (!PALETTES.includes(design.palette)) errors.push(`${at}: palette must be one of ${PALETTES.join(", ")}`);
    for (const motif of design.motifs ?? []) {
      if (!MOTIF_IDS.includes(motif)) errors.push(`${at}: unknown motif "${motif}" (one of ${MOTIF_IDS.join(", ")})`);
    }
    for (const region of design.regions ?? []) {
      if (!REGION_IDS.includes(region)) errors.push(`${at}: unknown region "${region}" (one of ${REGION_IDS.join(", ")})`);
    }
    if (design.shape !== undefined && !SHAPE_IDS.includes(design.shape)) {
      errors.push(`${at}: shape must be one of ${SHAPE_IDS.join(", ")}`);
    }
    if (design.featured !== undefined && typeof design.featured !== "boolean") errors.push(`${at}: featured must be true or false`);

    // Tags: free words for search, but consistently written.
    const tags = design.tags ?? [];
    if (!Array.isArray(tags)) errors.push(`${at}: tags must be a list`);
    else {
      if (tags.length > MAX_TAGS) errors.push(`${at}: at most ${MAX_TAGS} tags`);
      if (new Set(tags).size !== tags.length) errors.push(`${at}: duplicate tags`);
      for (const tag of tags) {
        if (!SLUG_PATTERN.test(tag)) errors.push(`${at}: tag "${tag}" must be lowercase words joined by hyphens`);
      }
    }

    // Colour palette (optional): named swatches, e.g. for colour rangoli.
    if (design.colours !== undefined) {
      if (!Array.isArray(design.colours) || design.colours.length === 0 || design.colours.length > MAX_COLOURS) {
        errors.push(`${at}: colours must be a list of 1–${MAX_COLOURS} { name, hex }`);
      } else {
        design.colours.forEach((colour, index) => {
          if (!colour?.name?.trim() || !HEX_COLOUR.test(colour?.hex ?? "")) {
            errors.push(`${at}.colours[${index}]: needs a name and a hex value like "#c0392b"`);
          }
        });
      }
    }

    // Dot grid: optional. null = freehand. Never guessed: every number given must be real.
    if (design.grid !== null) {
      const grid = design.grid ?? {};
      for (const key of Object.keys(grid)) {
        if (!GRID_FIELDS.has(key)) errors.push(`${at}: unknown grid field "${key}"`);
      }
      if (!GRID_TYPES.includes(grid.type)) errors.push(`${at}: grid.type must be one of ${GRID_TYPES.join(", ")}, or grid must be null`);
      if (!isPositiveInt(grid.dots)) errors.push(`${at}: grid.dots must be a positive integer`);
      if (!isPositiveInt(grid.size)) errors.push(`${at}: grid.size (dots in the widest row) must be a positive integer`);
      if (isPositiveInt(grid.dots) && isPositiveInt(grid.size) && grid.size > grid.dots) errors.push(`${at}: grid.size can't exceed grid.dots`);
      for (const key of ["rows", "columns"]) {
        if (grid[key] !== undefined && !isPositiveInt(grid[key])) errors.push(`${at}: grid.${key} must be a positive integer`);
      }
    }
    if (design.loops !== undefined) {
      if (!isPositiveInt(design.loops)) errors.push(`${at}: loops must be a positive integer`);
      if (design.grid === null) errors.push(`${at}: loops describes a dot-grid kolam; remove it for freehand designs`);
    }

    // Files.
    checkArtworkFile(design.artwork, `${at}.artwork`, design.slug, errors, { alt: true });
    if (design.thumbnail !== undefined) checkArtworkFile(design.thumbnail, `${at}.thumbnail`, design.slug, errors);
    if (design.download !== undefined) {
      if (!design.download?.src?.startsWith(ARTWORK_DIR) || !imageFormat(design.download.src)) {
        errors.push(`${at}.download.src must be an image under ${ARTWORK_DIR}`);
      }
    }
    for (const src of [design.artwork?.src, design.thumbnail?.src, design.download?.src].filter(Boolean)) {
      if (artworkOwners.has(src) && artworkOwners.get(src) !== design.slug) {
        errors.push(`${at}: ${src} is already used by "${artworkOwners.get(src)}"`);
      }
      artworkOwners.set(src, design.slug);
    }

    // Credit and dates.
    if (!design.credit?.author) errors.push(`${at}: credit.author is required`);
    if (!ALLOWED_LICENSES.includes(design.credit?.license)) {
      errors.push(`${at}: credit.license must be one of ${ALLOWED_LICENSES.join(", ")}`);
    }
    if (design.credit?.sourceUrl && !/^https:\/\//.test(design.credit.sourceUrl)) errors.push(`${at}: credit.sourceUrl must be an https:// link`);
    if (!DATE_PATTERN.test(design.addedOn ?? "") || Number.isNaN(Date.parse(design.addedOn))) {
      errors.push(`${at}: addedOn must be a real date, YYYY-MM-DD`);
    }
    // Drawing time is optional and only shown when someone has timed it.
    if (design.drawingTime !== undefined) {
      const { minutes, verifiedBy } = design.drawingTime ?? {};
      if (!isPositiveInt(minutes) || !verifiedBy) {
        errors.push(`${at}: drawingTime needs whole minutes and verifiedBy (who timed it)`);
      }
    }
  }

  for (const collection of collections) {
    const at = `collections["${collection.slug}"]`;
    for (const field of ["name", "title", "description"]) {
      if (!collection[field]) errors.push(`${at}: ${field} is required`);
    }
    // Every collection page needs real introductory text, not just a grid.
    if (!Array.isArray(collection.intro) || collection.intro.length === 0) errors.push(`${at}: intro must be a non-empty list of paragraphs`);
    if ((collection.title ?? "").replace("{kind}", "").includes("{")) errors.push(`${at}: title supports only the {kind} placeholder`);
    if (Boolean(collection.designs) === Boolean(collection.match)) errors.push(`${at}: needs either designs (a curated list) or match (a rule), not both`);
    for (const slug of collection.designs ?? []) {
      if (!designSlugs.has(slug)) errors.push(`${at}: unknown design "${slug}"`);
    }
    if (collection.match) {
      const keys = Object.keys(collection.match);
      if (keys.length !== 1 || !RULE_KEYS.includes(keys[0])) errors.push(`${at}: match needs exactly one of ${RULE_KEYS.join(", ")}`);
      const { difficulty, category, palette, motif, region, occasionKind } = collection.match;
      if (difficulty !== undefined && !DIFFICULTIES.includes(difficulty)) errors.push(`${at}: unknown difficulty`);
      if (category !== undefined && !categorySlugs.has(category)) errors.push(`${at}: unknown category`);
      if (palette !== undefined && !PALETTES.includes(palette)) errors.push(`${at}: unknown palette`);
      if (motif !== undefined && !MOTIF_IDS.includes(motif)) errors.push(`${at}: unknown motif`);
      if (region !== undefined && !REGION_IDS.includes(region)) errors.push(`${at}: unknown region`);
      if (occasionKind !== undefined && !OCCASION_KINDS.includes(occasionKind)) errors.push(`${at}: unknown occasion kind`);
    }
  }

  if (!designSlugs.has(home.hero?.design)) errors.push(`home.hero: unknown design "${home.hero?.design}"`);
  home.browse.forEach((tile, index) => {
    const at = `home.browse[${index}]`;
    if (tile.category) {
      if (!categorySlugs.has(tile.category)) errors.push(`${at}: unknown category "${tile.category}"`);
    } else if (tile.collection) {
      if (!collections.some((collection) => collection.slug === tile.collection)) errors.push(`${at}: unknown collection "${tile.collection}"`);
      if (tile.image) checkImage(tile.image, at, designSlugs, errors);
    } else {
      if (!tile.title || !tile.href) errors.push(`${at}: needs a category, or a title and href`);
      checkImage(tile.image, at, designSlugs, errors);
    }
  });
  for (const slug of home.featured) {
    if (!designSlugs.has(slug)) errors.push(`home.featured: unknown design "${slug}"`);
  }
  for (const slug of home.occasions) {
    if (!occasionSlugs.has(slug)) errors.push(`home.occasions: unknown occasion "${slug}"`);
  }

  checkExplore(explore, { categorySlugs, errors });
  checkGuides(guides, designs, errors);

  if (errors.length > 0) {
    throw new Error(`Invalid content in /data:\n  - ${errors.join("\n  - ")}`);
  }
}
