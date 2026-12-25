// Relative imports (not "@/"), so Node scripts can run the same checks:
// scripts/validate-content.mjs also checks the files on disk.
import { ALLOWED_LICENSES, ARTWORK_TYPES, DIFFICULTY_LEVELS, GRID_TYPES, MOTIFS, PALETTES, REGIONS, SHAPES } from "../constants/designs.js";
import { matchesRule } from "./catalogue.js";
import {
  derivativePaths,
  imageFormat,
  variantPath,
  SOURCE_FOLDERS,
  SOURCE_FORMATS,
  WATERMARK_POSITIONS,
  WATERMARK_STYLES,
} from "./artwork.js";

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
  "source", "artwork", "thumbnail", "download", "description", "credit", "addedOn", "featured",
  "palette", "colours", "shape", "motifs", "regions", "drawingTime", "artworkType", "variants",
]);
const ARTWORK_TYPE_IDS = ARTWORK_TYPES.map((type) => type.id);
const MAX_VARIANTS = 6;
const GRID_FIELDS = new Set(["type", "size", "rows", "columns", "dots", "layout"]);
const isPositiveInt = (value) => Number.isInteger(value) && value > 0;

const SOURCE_FIELDS = new Set(["file", "watermark"]);
const GENERATED = "run npm run images:process";

/**
 * A public image of a design. Pages may only use the derivatives
 * scripts/process-images.mjs makes from source.file, at their fixed paths
 * (descriptive, slug-named files help image search and make every file
 * traceable to its record).
 */
function checkArtworkFile(file, at, expected, errors, { alt = false } = {}) {
  if (!file || typeof file.src !== "string") return errors.push(`${at}.src is required (${GENERATED})`);
  const allowed = [expected].flat();
  if (!allowed.includes(file.src)) errors.push(`${at}.src must be ${allowed.join(" or ")}, the generated image (${GENERATED})`);
  if (!(isPositiveInt(file.width) && isPositiveInt(file.height))) errors.push(`${at}: width and height (pixels) are required`);
  if (alt && !file.alt?.trim()) errors.push(`${at}.alt is required (describe what the design looks like)`);
}

/** source: the clean original, under assets/source-images/<folder>/, plus optional watermark settings. */
function checkSource(design, at, errors) {
  const { source } = design;
  if (!source || typeof source.file !== "string") {
    errors.push(`${at}: source.file is required: the original image under assets/source-images/, e.g. "kolams/${design.slug}.svg"`);
    return false;
  }
  for (const key of Object.keys(source)) {
    if (!SOURCE_FIELDS.has(key)) errors.push(`${at}: unknown source field "${key}"`);
  }
  const parts = source.file.split("/");
  const extension = source.file.split(".").pop().toLowerCase();
  let ok = true;
  if (parts.length !== 2 || !SOURCE_FOLDERS.includes(parts[0])) {
    errors.push(`${at}: source.file must be <folder>/<file> with folder one of ${SOURCE_FOLDERS.join(", ")}`);
    ok = false;
  } else if (!parts[1].startsWith(design.slug)) errors.push(`${at}: the source file name must start with the slug "${design.slug}"`);
  if (!SOURCE_FORMATS.includes(extension)) errors.push(`${at}: source.file must be one of ${SOURCE_FORMATS.join(", ")}`);
  const watermark = source.watermark;
  if (watermark !== undefined) {
    if (typeof watermark !== "object" || watermark === null) errors.push(`${at}: source.watermark must be { position, style }`);
    else {
      for (const key of Object.keys(watermark)) {
        if (!["position", "style"].includes(key)) errors.push(`${at}: unknown source.watermark field "${key}"`);
      }
      if (watermark.position !== undefined && !WATERMARK_POSITIONS.includes(watermark.position)) {
        errors.push(`${at}: source.watermark.position must be one of ${WATERMARK_POSITIONS.join(", ")}`);
      }
      if (watermark.style !== undefined && !WATERMARK_STYLES.includes(watermark.style)) {
        errors.push(`${at}: source.watermark.style must be one of ${WATERMARK_STYLES.join(", ")}`);
      }
    }
  }
  return ok;
}
const RULE_KEYS = ["difficulty", "category", "palette", "motif", "region", "occasionKind", "arrangement", "tag", "guide"];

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

const FEATURE_ICONS = ["grid", "levels", "calendar", "message", "check", "heart", "search", "download", "share", "phone"];

/** Items of a feature row (home "intro", About "features"): icon, text and one optional target. */
export function checkFeatureItems(items, at, collections) {
  const errors = [];
  items.forEach((item, index) => {
    const here = `${at}[${index}]`;
    if (!item.title || !item.text) errors.push(`${here}: needs title and text`);
    if (!FEATURE_ICONS.includes(item.icon)) errors.push(`${here}: icon must be one of ${FEATURE_ICONS.join(", ")}`);
    const targets = ["href", "collection", "series", "contact"].filter((key) => item[key] !== undefined);
    if (targets.length > 1) errors.push(`${here}: use only one of href, collection, series, contact`);
    if (item.href !== undefined && !/^\/[a-z0-9/#?=&-]*$/.test(item.href)) errors.push(`${here}.href: must be a site path`);
    for (const key of ["collection", "series"]) {
      if (item[key] !== undefined && !collections.some((collection) => collection.slug === item[key])) errors.push(`${here}.${key}: unknown collection "${item[key]}"`);
    }
    if (item.series !== undefined && !collections.find((collection) => collection.slug === item.series)?.series) errors.push(`${here}.series: "${item.series}" is not a day-by-day series`);
  });
  return errors;
}

/** { title?, description? }: the layout adds the site name, so titles must not. */
export function checkSeo(seo, at) {
  if (seo === undefined) return [];
  const errors = [];
  if (typeof seo !== "object" || seo === null) return [`${at}: must be an object with title and/or description`];
  for (const key of Object.keys(seo)) if (!["title", "description"].includes(key)) errors.push(`${at}: unknown field "${key}"`);
  if (seo.title !== undefined) {
    if (typeof seo.title !== "string" || !seo.title.trim()) errors.push(`${at}.title: must be text`);
    else if (/rangoli atlas/i.test(seo.title)) errors.push(`${at}.title: leave out the site name (the layout adds it)`);
    else if (seo.title.length > 70) errors.push(`${at}.title: ${seo.title.length} characters, keep it to 70`);
  }
  if (seo.description !== undefined) {
    if (typeof seo.description !== "string" || !seo.description.trim()) errors.push(`${at}.description: must be text`);
    else if (seo.description.length > 160) errors.push(`${at}.description: ${seo.description.length} characters, keep it to 160`);
  }
  return errors;
}

export function validateContent({ families, categories, occasions, designs, collections, home, explore, guides = {}, about }) {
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

    // How the artwork was made: never leave a reader guessing whether it is a photograph.
    if (!ARTWORK_TYPE_IDS.includes(design.artworkType)) errors.push(`${at}: artworkType must be one of ${ARTWORK_TYPE_IDS.join(", ")}`);

    // Files: the original, and the generated public images.
    if (checkSource(design, at, errors)) {
      const expected = derivativePaths(design);
      checkArtworkFile(design.artwork, `${at}.artwork`, expected.main, errors, { alt: true });
      checkArtworkFile(design.thumbnail, `${at}.thumbnail`, expected.thumbnail, errors);
      checkArtworkFile(design.download, `${at}.download`, [expected.download, derivativePaths(design, "jpg").download], errors);
      // Alternate colourways: the same design in other colours, each from its own original.
      if (design.variants !== undefined) {
        if (!Array.isArray(design.variants) || design.variants.length === 0 || design.variants.length > MAX_VARIANTS) {
          errors.push(`${at}: variants must be a list of 1–${MAX_VARIANTS} colourways`);
        } else {
          const ids = new Set();
          design.variants.forEach((variant, index) => {
            const v = `${at}.variants[${index}]`;
            for (const key of Object.keys(variant ?? {})) {
              if (!["id", "label", "source", "colours", "image"].includes(key)) errors.push(`${v}: unknown field "${key}"`);
            }
            if (!SLUG_PATTERN.test(variant?.id ?? "")) errors.push(`${v}.id must be lowercase words joined by hyphens`);
            if (ids.has(variant?.id)) errors.push(`${v}: duplicate colourway id "${variant.id}"`);
            ids.add(variant?.id);
            if (!variant?.label?.trim()) errors.push(`${v}.label is required (e.g. "Indigo and gold")`);
            const file = variant?.source?.file ?? "";
            if (!file.startsWith(`${design.source.file.split("/")[0]}/${design.slug}-`)) {
              errors.push(`${v}.source.file must be in the same folder as the design's original and start with "${design.slug}-"`);
            }
            if (variant?.colours !== undefined && (!Array.isArray(variant.colours) || variant.colours.some((c) => !c?.name || !HEX_COLOUR.test(c?.hex ?? "")))) {
              errors.push(`${v}.colours must be a list of { name, hex }`);
            }
            checkArtworkFile(variant?.image, `${v}.image`, variantPath(design, variant ?? {}), errors);
          });
        }
      }
    }
    for (const src of [design.artwork?.src, design.thumbnail?.src, design.download?.src, ...(design.variants ?? []).map((v) => v?.image?.src)].filter(Boolean)) {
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
    // credit.watermark: true records an artist's permission to add the Rangoli Atlas mark; false opts out.
    if (design.credit?.watermark !== undefined && typeof design.credit.watermark !== "boolean") {
      errors.push(`${at}: credit.watermark must be true (the artist agreed to the watermark) or false (never watermark)`);
    }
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
      const { difficulty, category, palette, motif, region, occasionKind, arrangement } = collection.match;
      if (collection.match.guide !== undefined && typeof collection.match.guide !== "boolean") errors.push(`${at}: guide must be true or false`);
      if (collection.match.tag !== undefined && !SLUG_PATTERN.test(collection.match.tag)) errors.push(`${at}: tag must be lowercase words joined by hyphens`);
      if (arrangement !== undefined && !["ner-pulli", "idukku-pulli"].includes(arrangement)) errors.push(`${at}: arrangement must be ner-pulli or idukku-pulli`);
      if (difficulty !== undefined && !DIFFICULTIES.includes(difficulty)) errors.push(`${at}: unknown difficulty`);
      if (category !== undefined && !categorySlugs.has(category)) errors.push(`${at}: unknown category`);
      if (palette !== undefined && !PALETTES.includes(palette)) errors.push(`${at}: unknown palette`);
      if (motif !== undefined && !MOTIF_IDS.includes(motif)) errors.push(`${at}: unknown motif`);
      if (region !== undefined && !REGION_IDS.includes(region)) errors.push(`${at}: unknown region`);
      if (occasionKind !== undefined && !OCCASION_KINDS.includes(occasionKind)) errors.push(`${at}: unknown occasion kind`);
    }
  }

  // Series: a hand-picked list in day order, with themed chapters and seasons.
  const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
  collections.forEach((collection, index) => {
    const { series } = collection;
    if (series === undefined) return;
    const at = `collections[${index}].series`;
    if (!Array.isArray(collection.designs)) { errors.push(`${at}: a series needs a hand-picked "designs" list in day order`); return; }
    if (!Number.isInteger(series.length) || series.length < 1 || series.length > 48) errors.push(`${at}.length: a whole number from 1 to 48`);
    if (typeof series.unit !== "string" || !series.unit) errors.push(`${at}.unit: needed, e.g. "Day"`);
    if (collection.designs.length > series.length) errors.push(`${at}: ${collection.designs.length} designs for ${series.length} days`);
    const seen = new Set();
    collection.designs.forEach((slug, k) => {
      if (seen.has(slug)) errors.push(`${at}: "${slug}" is listed for two days (day ${k + 1})`);
      seen.add(slug);
      if (!designSlugs.has(slug)) errors.push(`${at}: day ${k + 1} is an unknown design "${slug}"`);
    });
    let expected = 1;
    for (const [k, chapter] of (series.chapters ?? []).entries()) {
      if (!chapter.title) errors.push(`${at}.chapters[${k}]: title needed`);
      if (chapter.from !== expected || !(chapter.to >= chapter.from)) errors.push(`${at}.chapters[${k}]: should start at day ${expected} and end on or after it`);
      expected = chapter.to + 1;
    }
    if (expected !== series.length + 1) errors.push(`${at}.chapters: must cover days 1 to ${series.length} without gaps`);
    for (const [k, season] of (series.seasons ?? []).entries()) {
      if (!ISO_DATE.test(season.start ?? "") || !ISO_DATE.test(season.end ?? "") || season.end < season.start) {
        errors.push(`${at}.seasons[${k}]: start and end must be YYYY-MM-DD, end after start`);
      }
    }
  });

  // Cover: a design shown for the collection, which must be one of its designs.
  collections.forEach((collection, index) => {
    if (collection.cover === undefined) return;
    if (!designSlugs.has(collection.cover)) errors.push(`collections[${index}].cover: unknown design "${collection.cover}"`);
    else if (collection.designs && !collection.designs.includes(collection.cover)) errors.push(`collections[${index}].cover: "${collection.cover}" is not in this collection`);
    else if (collection.match && !matchesRule(designs.find((design) => design.slug === collection.cover), collection.match, new Map(occasions.map((o) => [o.slug, o.kind])), new Set(Object.keys(guides)))) {
      errors.push(`collections[${index}].cover: "${collection.cover}" is not in this collection`);
    }
  });

  // Subgroups: links from a collection to the pages inside it (occasions, styles, other collections).
  const collectionSlugs = new Set(collections.map((item) => item.slug));
  collections.forEach((collection, index) => {
    for (const [k, group] of (collection.subgroups ?? []).entries()) {
      const at = `collections[${index}].subgroups[${k}]`;
      const keys = ["occasion", "category", "collection"].filter((key) => group?.[key] !== undefined);
      if (keys.length !== 1) { errors.push(`${at}: needs exactly one of occasion, category, collection`); continue; }
      const [key] = keys;
      const known = { occasion: occasionSlugs, category: categorySlugs, collection: collectionSlugs }[key];
      if (!known.has(group[key])) errors.push(`${at}: unknown ${key} "${group[key]}"`);
      if (group[key] === collection.slug) errors.push(`${at}: a collection can't contain itself`);
    }
  });

  if (!designSlugs.has(home.hero?.design)) errors.push(`home.hero: unknown design "${home.hero?.design}"`);
  for (const key of ["description", "descriptionWithoutSeries"]) {
    if (typeof home.hero?.[key] !== "string" || !home.hero[key].trim()) errors.push(`home.hero.${key}: required text`);
  }
  // "A collection for everyone": each item points at something that exists.
  if (home.intro !== undefined) {
    if (typeof home.intro.title !== "string" || !Array.isArray(home.intro.items)) errors.push("home.intro: needs a title and items");
    else errors.push(...checkFeatureItems(home.intro.items, "home.intro.items", collections));
  }
  // About page (data/about.json), when given.
  if (about !== undefined) {
    for (const key of ["title", "tagline"]) if (typeof about[key] !== "string" || !about[key].trim()) errors.push(`about.${key}: required text`);
    for (const [key, list] of [["intro", about.intro], ["community.body", about.community?.body]]) {
      if (!Array.isArray(list) || list.length === 0 || list.some((p) => typeof p !== "string" || !p.trim())) errors.push(`about.${key}: must be a list of paragraphs`);
    }
    for (const slug of about.artwork ?? []) if (!designSlugs.has(slug)) errors.push(`about.artwork: unknown design "${slug}"`);
    if (!Array.isArray(about.features?.items)) errors.push("about.features: needs a title and items");
    else errors.push(...checkFeatureItems(about.features.items, "about.features.items", collections));
  }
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

  // An occasion served by a collection: the collection must exist and hold
  // every design tagged with the occasion, so the redirect loses nothing.
  for (const occasion of occasions) {
    if (occasion.landing === undefined) continue;
    const at = `occasions["${occasion.slug}"].landing`;
    const target = collections.find((collection) => collection.slug === occasion.landing?.collection);
    if (!target) {
      errors.push(`${at}: unknown collection "${occasion.landing?.collection}"`);
    } else if (Array.isArray(target.designs)) {
      for (const design of designs.filter((item) => item.occasions?.includes(occasion.slug))) {
        if (!target.designs.includes(design.slug)) errors.push(`${at}: "${design.slug}" is tagged ${occasion.slug} but is not in "${target.slug}"`);
      }
    }
  }

  // Optional "about" sections on collection pages: [{ heading, body: [paragraphs] }].
  for (const collection of collections) {
    if (collection.about === undefined) continue;
    const at = `collections["${collection.slug}"].about`;
    if (!Array.isArray(collection.about)) errors.push(`${at}: must be a list of { heading, body }`);
    else collection.about.forEach((section, index) => {
      if (typeof section?.heading !== "string" || !section.heading.trim()) errors.push(`${at}[${index}]: needs a heading`);
      if (!Array.isArray(section?.body) || section.body.length === 0 || section.body.some((p) => typeof p !== "string" || !p.trim())) errors.push(`${at}[${index}]: body must be a list of paragraphs`);
    });
  }

  // Optional search titles and descriptions for listing pages.
  for (const [list, name] of [[categories, "categories"], [occasions, "occasions"], [collections, "collections"]]) {
    for (const item of list) errors.push(...checkSeo(item.seo, `${name}["${item.slug}"].seo`));
  }
  // "New to Kolam?" shows hand-picked designs: they must be beginner kolams,
  // so the section never promises a kolam lesson and shows a rangoli.
  const kolamCategories = new Set(categories.filter((category) => category.family === "kolam").map((category) => category.slug));
  const picks = home.beginner?.designs ?? [];
  if (picks.length < 1 || picks.length > 6) errors.push("home.beginner.designs: list 1 to 6 designs");
  for (const slug of picks) {
    const design = designs.find((item) => item.slug === slug);
    if (!design) errors.push(`home.beginner.designs: unknown design "${slug}"`);
    else if (design.difficulty !== "beginner") errors.push(`home.beginner.designs: "${slug}" is ${design.difficulty}, not beginner`);
    else if (!kolamCategories.has(design.category)) errors.push(`home.beginner.designs: "${slug}" is not a kolam`);
  }
  if (home.seasonal !== undefined) {
    const target = collections.find((item) => item.slug === home.seasonal.collection);
    if (!target) errors.push(`home.seasonal: unknown collection "${home.seasonal.collection}"`);
    else if (!target.series) errors.push(`home.seasonal: "${target.slug}" is not a series`);
    for (const key of ["title", "description", "cta"]) if (!home.seasonal[key]) errors.push(`home.seasonal.${key}: needed`);
  }
  if (home.guide !== undefined && !guides[home.guide]) errors.push(`home.guide: "${home.guide}" has no step-by-step guide`);

  checkExplore(explore, { categorySlugs, errors });
  for (const [index, ref] of (explore.startWith ?? []).entries()) {
    const [key, slug] = Object.entries(ref ?? {})[0] ?? [];
    const known = { category: categorySlugs, occasion: occasionSlugs, collection: new Set(collections.map((item) => item.slug)) }[key];
    if (!known || Object.keys(ref).length !== 1) errors.push(`explore.startWith[${index}]: use one of category, collection, occasion`);
    else if (!known.has(slug)) errors.push(`explore.startWith[${index}]: unknown ${key} "${slug}"`);
  }
  checkGuides(guides, designs, errors);

  if (errors.length > 0) {
    throw new Error(`Invalid content in /data:\n  - ${errors.join("\n  - ")}`);
  }
}
