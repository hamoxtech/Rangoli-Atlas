/**
 * Content check: everything lib/validate-data.js checks (shape and
 * cross-references), plus what only the file system can tell:
 *
 * - every image a record points to exists in /public (errors);
 * - declared width/height match the file's shape, so pages don't shift or
 *   crop while loading (errors);
 * - share images exist for every design (errors; run `npm run images`);
 * - very large files and artwork no design uses (warnings).
 *
 * Runs before every `npm run build` (prebuild) and as `npm run validate`.
 * Exits with code 1 on errors.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { imageFormat, ARTWORK_DIR } from "../lib/artwork.js";
import { designShareImagePath } from "../lib/routes.js";
import { validateContent } from "../lib/validate-data.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const RASTER_WARN_BYTES = 1.5 * 1024 * 1024;
const THUMB_WARN_BYTES = 200 * 1024;
const SVG_WARN_BYTES = 300 * 1024;
const RATIO_TOLERANCE = 0.01;

export function loadContent(root = ROOT) {
  const read = (name) => JSON.parse(readFileSync(`${root}data/${name}.json`, "utf8"));
  return {
    families: read("families"),
    categories: read("categories"),
    occasions: read("occasions"),
    designs: read("designs"),
    collections: read("collections"),
    home: read("home"),
    explore: read("explore"),
    guides: read("guides"),
  };
}

/** width/height of an SVG from its attributes, else its viewBox. */
function svgSize(file) {
  const head = readFileSync(file, "utf8").slice(0, 2000);
  const tag = /<svg\b[^>]*>/i.exec(head)?.[0] ?? "";
  const number = (name) => Number(new RegExp(`\\b${name}="([\\d.]+)(?:px)?"`).exec(tag)?.[1]);
  const width = number("width");
  const height = number("height");
  if (width && height) return { width, height };
  const box = /viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/.exec(tag);
  return box ? { width: Number(box[1]), height: Number(box[2]) } : null;
}

/** sharp ships with Next.js; if it can't load here, raster sizes are skipped. */
function loadSharp(root) {
  for (const base of [root, ROOT]) {
    try {
      return createRequire(`${base}package.json`)("sharp");
    } catch {
      // try the next location
    }
  }
  return null;
}

/** Every local image a record refers to, with where it is referenced. */
function referencedImages(content) {
  const images = [];
  const add = (image, at, { size = true } = {}) => image?.src && images.push({ ...image, at, checkSize: size && !image.design });
  for (const design of content.designs) {
    const at = `designs["${design.slug}"]`;
    add(design.artwork, `${at}.artwork`);
    add(design.thumbnail, `${at}.thumbnail`);
    add(design.download, `${at}.download`, { size: false });
    add({ src: designShareImagePath(design.slug), width: 1200, height: 630 }, `${at} share image (npm run images)`);
  }
  for (const category of content.categories) add(category.image, `categories["${category.slug}"].image`, { size: false });
  content.home.browse.forEach((tile, index) => add(tile.image, `home.browse[${index}].image`, { size: false }));
  for (const [slug, guide] of Object.entries(content.guides)) {
    add(guide.dotGrid, `guides["${slug}"].dotGrid`);
    guide.steps.forEach((step, index) => add(step.image, `guides["${slug}"].steps[${index}].image`));
  }
  return images;
}

export async function checkAssets(content, root = ROOT) {
  const errors = [];
  const warnings = [];
  const sharp = loadSharp(root);
  if (!sharp) warnings.push("sharp could not be loaded: raster image sizes were not checked");

  for (const image of referencedImages(content)) {
    const file = `${root}public${image.src}`;
    if (!existsSync(file)) {
      errors.push(`${image.at}: file not found: public${image.src}`);
      continue;
    }
    const bytes = statSync(file).size;
    const format = imageFormat(image.src);
    if (image.at.endsWith(".thumbnail") && bytes > THUMB_WARN_BYTES) warnings.push(`${image.at}: ${Math.round(bytes / 1024)} KB is large for a thumbnail`);
    else if (format?.vector && bytes > SVG_WARN_BYTES) warnings.push(`${image.at}: ${Math.round(bytes / 1024)} KB SVG; consider simplifying paths`);
    else if (format && !format.vector && bytes > RASTER_WARN_BYTES) warnings.push(`${image.at}: ${(bytes / 1048576).toFixed(1)} MB; resize to about 2000 px before adding`);

    if (!image.checkSize || !(image.width > 0 && image.height > 0)) continue;
    let actual = null;
    if (format?.vector) actual = svgSize(file);
    else if (sharp) {
      const meta = await sharp(file).metadata();
      actual = { width: meta.width, height: meta.height };
    }
    if (!actual) continue;
    const declared = image.width / image.height;
    const real = actual.width / actual.height;
    if (Math.abs(declared - real) / real > RATIO_TOLERANCE) {
      errors.push(`${image.at}: declared ${image.width}×${image.height} but the file is ${actual.width}×${actual.height} (shape differs)`);
    } else if (!format?.vector && (image.width > actual.width * 1.01 || image.height > actual.height * 1.01)) {
      errors.push(`${image.at}: declared ${image.width}×${image.height} but the file is only ${actual.width}×${actual.height}`);
    }
  }

  // Artwork files no design uses: usually a rename that was half done.
  const used = new Set(content.designs.flatMap((d) => [d.artwork?.src, d.thumbnail?.src, d.download?.src]).filter(Boolean));
  const dir = `${root}public${ARTWORK_DIR}`;
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    if (!used.has(`${ARTWORK_DIR}${name}`)) warnings.push(`public${ARTWORK_DIR}${name} is not used by any design`);
  }
  return { errors, warnings };
}

async function main() {
  const content = loadContent();
  try {
    validateContent(content);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  const { errors, warnings } = await checkAssets(content);
  for (const warning of warnings) console.warn(`warning: ${warning}`);
  if (errors.length > 0) {
    console.error(`Content check failed:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
  console.log(`Content OK: ${content.designs.length} designs, ${content.categories.length} styles, ${content.collections.length} collections${warnings.length ? `, ${warnings.length} warnings` : ""}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
