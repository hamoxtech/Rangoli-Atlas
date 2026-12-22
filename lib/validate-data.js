import { ALLOWED_LICENSES, DIFFICULTY_LEVELS, GRID_TYPES, PALETTES } from "@/constants/designs";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DIFFICULTIES = DIFFICULTY_LEVELS.map((level) => level.id);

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
  typeof src === "string" && src.startsWith(`/artwork/guides/${slug}/`) && src.endsWith(".svg");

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
      if (!GUIDE_IMAGE(image.src, slug)) errors.push(`${at}.${where}: src must be an SVG under /artwork/guides/${slug}/`);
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
    checkImage(category.image, at, designSlugs, errors);
  }

  for (const design of designs) {
    const at = `designs["${design.slug}"]`;

    if (!design.title) errors.push(`${at}: missing title`);
    if (!categorySlugs.has(design.category)) {
      errors.push(`${at}: unknown category "${design.category}"`);
    }
    for (const occasion of design.occasions ?? []) {
      if (!occasionSlugs.has(occasion)) errors.push(`${at}: unknown occasion "${occasion}"`);
    }
    if (!DIFFICULTIES.includes(design.difficulty)) {
      errors.push(`${at}: difficulty must be one of ${DIFFICULTIES.join(", ")}`);
    }
    if (design.grid !== null) {
      if (!GRID_TYPES.includes(design.grid?.type)) {
        errors.push(`${at}: grid.type must be one of ${GRID_TYPES.join(", ")}, or grid must be null`);
      }
      if (!Number.isInteger(design.grid?.dots) || design.grid.dots < 1) {
        errors.push(`${at}: grid.dots must be a positive integer`);
      }
      if (!Number.isInteger(design.grid?.size) || design.grid.size < 1) {
        errors.push(`${at}: grid.size (dots in the widest row) must be a positive integer`);
      }
    }
    if (!PALETTES.includes(design.palette)) errors.push(`${at}: palette must be one of ${PALETTES.join(", ")}`);
    if (design.loops !== undefined && !(Number.isInteger(design.loops) && design.loops > 0)) {
      errors.push(`${at}: loops must be a positive integer`);
    }

    const { artwork } = design;
    if (!artwork?.src?.startsWith("/artwork/designs/") || !artwork.src.endsWith(".svg")) {
      errors.push(`${at}: artwork.src must be an SVG under /artwork/designs/`);
    }
    if (!(artwork?.width > 0 && artwork?.height > 0)) {
      errors.push(`${at}: artwork.width and artwork.height are required`);
    }
    if (!artwork?.alt) errors.push(`${at}: artwork.alt is required`);

    if (!design.credit?.author) errors.push(`${at}: credit.author is required`);
    if (!ALLOWED_LICENSES.includes(design.credit?.license)) {
      errors.push(`${at}: credit.license must be one of ${ALLOWED_LICENSES.join(", ")}`);
    }
    if (!DATE_PATTERN.test(design.addedOn ?? "")) {
      errors.push(`${at}: addedOn must be YYYY-MM-DD`);
    }
    // Drawing time is optional and only shown when someone has timed it.
    if (design.drawingTime !== undefined) {
      const { minutes, verifiedBy } = design.drawingTime ?? {};
      if (!(Number.isInteger(minutes) && minutes > 0) || !verifiedBy) {
        errors.push(`${at}: drawingTime needs whole minutes and verifiedBy (who timed it)`);
      }
    }
  }

  for (const collection of collections) {
    for (const slug of collection.designs ?? []) {
      if (!designSlugs.has(slug)) {
        errors.push(`collections["${collection.slug}"]: unknown design "${slug}"`);
      }
    }
  }

  if (!designSlugs.has(home.hero?.design)) errors.push(`home.hero: unknown design "${home.hero?.design}"`);
  home.browse.forEach((tile, index) => {
    const at = `home.browse[${index}]`;
    if (tile.category) {
      if (!categorySlugs.has(tile.category)) errors.push(`${at}: unknown category "${tile.category}"`);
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
