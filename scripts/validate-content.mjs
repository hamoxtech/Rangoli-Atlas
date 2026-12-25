/**
 * Content check: everything lib/validate-data.js checks (shape and
 * cross-references), plus what only the file system can tell:
 *
 * - every design's original exists in assets/source-images, and its public
 *   images were generated from it by scripts/process-images.mjs, are
 *   current and unedited (errors; run `npm run images:process`);
 * - every image a record points to exists in /public (errors);
 * - declared width/height match the file's shape, so pages don't shift or
 *   crop while loading (errors);
 * - share images exist for every design (errors; run `npm run images`);
 * - very large files, generated images no design uses, files in
 *   public/images the pipeline didn't make, and unused originals (warnings).
 *
 * Runs before every `npm run build` (prebuild) and as `npm run validate`.
 * Exits with code 1 on errors.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { imageFormat, SOURCE_FOLDERS, SOURCE_ROOT } from "../lib/artwork.js";
import { designShareImagePath } from "../lib/routes.js";
import { validateContent } from "../lib/validate-data.js";
import { findStrays, planDesign, readManifest } from "./images/pipeline.mjs";
import { findNearDuplicates, fingerprint } from "./images/fingerprint.mjs";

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
    about: read("about"),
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
    (design.variants ?? []).forEach((variant, index) => add(variant.image, `${at}.variants[${index}].image`));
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

  // Originals and their generated public images.
  const manifest = await readManifest(root);
  const plans = [];
  for (const design of content.designs) {
    const at = `designs["${design.slug}"]`;
    const plan = await planDesign(root, design, manifest);
    plans.push(plan);
    if (plan.error) {
      errors.push(`${at}: ${plan.error}`);
      continue;
    }
    for (const output of plan.outputs) {
      if (output.status === "create") errors.push(`${at}: ${output.src} has not been generated (run npm run images:process)`);
      else if (output.status === "update") errors.push(`${at}: ${output.src} is out of date with its original or settings (run npm run images:process)`);
      else if (output.status === "conflict") errors.push(`${at}: public${output.src} ${output.reason}; only generated images may be published (run npm run images:process -- --force)`);
    }
    const download = plan.outputs.find((output) => output.kind === "download");
    if (download && design.download?.src !== download.src) errors.push(`${at}.download.src should be ${download.src} (run npm run images:process)`);
  }
  const { orphans, unknown } = await findStrays(root, manifest, plans);
  for (const src of orphans) warnings.push(`public${src} was generated for a design that no longer uses it (npm run images:process -- --prune)`);
  for (const src of unknown) warnings.push(`public${src} was not made by the image pipeline and is not used`);
  // Duplicates: the same original used twice, or two designs whose pictures
  // are the same (a re-encoded, resized or recoloured copy under a new name).
  const bySource = new Map();
  for (const plan of plans) {
    if (!plan.sourceHash) continue;
    if (bySource.has(plan.sourceHash)) errors.push(`designs["${plan.slug}"]: its original is the same file as designs["${bySource.get(plan.sourceHash)}"]`);
    else bySource.set(plan.sourceHash, plan.slug);
  }
  if (sharp) {
    const entries = [];
    for (const design of content.designs) {
      const file = `${root}public${design.thumbnail?.src ?? ""}`;
      if (!design.thumbnail?.src || !existsSync(file)) continue;
      try {
        entries.push({ id: design.slug, vector: await fingerprint(sharp, file) });
      } catch (error) {
        errors.push(`designs["${design.slug}"].thumbnail: unreadable image (${error.message.split("\n")[0]})`);
      }
    }
    const sameFile = new Set(plans.filter((plan) => plan.sourceHash && bySource.get(plan.sourceHash) !== plan.slug).map((plan) => plan.slug));
    for (const { a, b, score } of findNearDuplicates(entries.filter((entry) => !sameFile.has(entry.id)))) {
      errors.push(`designs["${b}"] looks like the same picture as designs["${a}"] (similarity ${score.toFixed(3)}); publish each pattern once, or add it as a colourway of the first`);
    }
  }

  const sources = new Set(content.designs.flatMap((design) => [design.source?.file, ...(design.variants ?? []).map((variant) => variant.source?.file)]));
  for (const folder of SOURCE_FOLDERS) {
    const dir = `${root}${SOURCE_ROOT}${folder}`;
    for (const name of existsSync(dir) ? readdirSync(dir) : []) {
      if (!name.startsWith(".") && !sources.has(`${folder}/${name}`)) warnings.push(`${SOURCE_ROOT}${folder}/${name} is not used by any design`);
    }
  }
  // Unverified artwork: kept out of the site until its rights are confirmed.
  const unverifiedFile = `${root}data/unverified.json`;
  if (existsSync(unverifiedFile)) {
    let entries = [];
    try {
      entries = JSON.parse(readFileSync(unverifiedFile, "utf8"));
      if (!Array.isArray(entries)) throw new Error("not a list");
    } catch (error) {
      errors.push(`data/unverified.json: ${error.message}`);
      entries = [];
    }
    const sourceHashes = new Set(plans.map((plan) => plan.sourceHash).filter(Boolean));
    entries.forEach((entry, index) => {
      const at = `unverified[${index}]`;
      if (!entry?.file || entry.file.includes("/") || entry.file.includes("\\")) return errors.push(`${at}.file must be a file name in assets/unverified/`);
      if (entry.status !== "unverified") errors.push(`${at}.status must be "unverified" (delete the entry once the rights are confirmed)`);
      if (!entry.foundAt?.trim()) errors.push(`${at}.foundAt: record where the artwork came from`);
      const path = `${root}assets/unverified/${entry.file}`;
      if (!existsSync(path)) return errors.push(`${at}: assets/unverified/${entry.file} not found`);
      if (sourceHashes.has(createHash("sha256").update(readFileSync(path)).digest("hex"))) {
        errors.push(`${at}: assets/unverified/${entry.file} is published as a design; confirm its rights before publishing`);
      }
    });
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
