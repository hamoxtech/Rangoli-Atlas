import { ALLOWED_LICENSES, DIFFICULTY_LEVELS, GRID_TYPES } from "@/constants/designs";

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
export function validateContent({ families, categories, occasions, designs, collections, home }) {
  const errors = [];

  const familySlugs = assertUniqueSlugs(families, "families", errors);
  const categorySlugs = assertUniqueSlugs(categories, "categories", errors);
  const occasionSlugs = assertUniqueSlugs(occasions, "occasions", errors);
  const designSlugs = assertUniqueSlugs(designs, "designs", errors);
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
    }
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

  if (errors.length > 0) {
    throw new Error(`Invalid content in /data:\n  - ${errors.join("\n  - ")}`);
  }
}
