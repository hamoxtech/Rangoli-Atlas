/**
 * Image pipeline: clean originals in assets/source-images/ → watermarked
 * public derivatives in public/images/. Used by scripts/process-images.mjs
 * (the CLI), scripts/validate-content.mjs (build check) and the tests.
 *
 * Safety rules:
 * - Inputs are always the originals in assets/source-images/; derivatives
 *   are never read back as inputs, so a watermark can't be applied twice.
 *   A source that is itself a derivative (it carries this pipeline's
 *   metadata marker, or matches a recorded output) is refused.
 * - Originals are only read, never written.
 * - Every written file is recorded in assets/image-manifest.json with its
 *   hash. A public file the pipeline didn't write, or that changed since it
 *   was written, is never overwritten without --force.
 * - Output is a function of (source bytes, settings): unchanged inputs are
 *   skipped, so runs are idempotent.
 *
 * Bump PIPELINE_VERSION whenever rendering changes (sizes, encoding, the
 * watermark's look) so every derivative is regenerated.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rename, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { LICENSES } from "../../constants/designs.js";
import { SITE } from "../../constants/site.js";
import {
  derivativePaths,
  variantPath,
  PUBLIC_IMAGE_ROOT,
  SOURCE_FORMATS,
  SOURCE_ROOT,
  watermarkOptions,
  watermarkPolicy,
} from "../../lib/artwork.js";
import { STROKE_RATIO, watermarkSvg, wordmarkWidth } from "./wordmark.mjs";

export const PIPELINE_VERSION = 2;
export const WATERMARK_TEXT = "RANGOLI ATLAS";
/** Written into every derivative's metadata; a source carrying it is refused. */
export const MARKER = "Rangoli Atlas image pipeline";
export const MANIFEST_FILE = "assets/image-manifest.json";
/** The artwork frame colour (--paper-deep): what shows through transparency on the site. */
export const FRAME = { r: 0xef, g: 0xe6, b: 0xd6 };

/**
 * The derivatives. longSide: target size of the longer edge (vectors are
 * rendered at it; rasters are never enlarged). capRatio: watermark letter
 * height relative to the shorter edge. Thumbnails are shown at about half
 * size on cards, so their mark is relatively larger.
 */
export const OUTPUTS = {
  main: { longSide: 1600, capRatio: 0.015 },
  thumbnail: { longSide: 600, capRatio: 0.022 },
  download: { longSide: 2400, capRatio: 0.013 },
  // Link previews (scripts/generate-share-images.mjs): small, so a larger mark.
  share: { longSide: 550, capRatio: 0.028 },
};
const MIN_CAP_PX = 10;
const MAX_TEXT_SHARE = 0.45; // of the image width
export const OPACITY = { base: 0.52, lowContrast: 0.6 };
const BUSY_STDEV = 0.09; // luminance spread under the mark that counts as "detail"

const sha = (buffer) => createHash("sha256").update(buffer).digest("hex");

/* ---------------- Manifest ---------------- */

export async function readManifest(root) {
  const file = join(root, MANIFEST_FILE);
  if (!existsSync(file)) return { version: 1, outputs: {} };
  return JSON.parse(await readFile(file, "utf8"));
}

export async function writeManifest(root, manifest) {
  const sorted = Object.fromEntries(Object.entries(manifest.outputs).sort(([a], [b]) => a.localeCompare(b)));
  await writeAtomic(join(root, MANIFEST_FILE), `${JSON.stringify({ version: 1, outputs: sorted }, null, 2)}\n`);
}

async function writeAtomic(file, data) {
  await mkdir(dirname(file), { recursive: true });
  const temp = `${file}.tmp-${process.pid}`;
  await writeFile(temp, data);
  await rename(temp, file);
}

/* ---------------- Settings ---------------- */

/** Credit and licence text embedded in each derivative's metadata. */
export function rightsFor(design) {
  const { author, license } = design.credit;
  const year = design.addedOn.slice(0, 4);
  const info = LICENSES[license];
  return {
    creator: author,
    rights: info?.url ? `${author}, licensed under ${info.label} (${info.url})` : `© ${year} ${author}`,
    licenseUrl: info?.url ?? null,
    title: design.title,
    description: design.artwork?.alt ?? design.title,
  };
}

/** Size profile of an output kind; alternate colourways ("variant:<id>") use the main size. */
export const profileFor = (kind) => (kind.startsWith("variant:") ? OUTPUTS.main : OUTPUTS[kind]);

/** Everything besides the source bytes that determines an output. */
export function settingsFor(design, kind) {
  const policy = watermarkPolicy(design);
  return {
    version: PIPELINE_VERSION,
    kind,
    ...profileFor(kind),
    watermark: policy.apply ? { text: WATERMARK_TEXT, ...watermarkOptions(design) } : null,
    rights: rightsFor(design),
  };
}

export const settingsHash = (design, kind) => sha(JSON.stringify(settingsFor(design, kind)));

/* ---------------- Planning ---------------- */

const sourcePath = (root, design) => join(root, SOURCE_ROOT, design.source.file);
const publicPath = (root, src) => join(root, "public", src);

/** PNG for vectors and images with transparency, JPEG otherwise. */
async function downloadExtension(file, buffer) {
  if (file.toLowerCase().endsWith(".svg")) return "png";
  const { hasAlpha } = await sharp(buffer).metadata();
  return hasAlpha ? "png" : "jpg";
}

/**
 * What needs doing for one design, without writing anything.
 * Output status: create | update | current | conflict.
 */
/**
 * Reads and checks one original: it must exist, be a supported, readable
 * image, and not be one of this pipeline's own outputs.
 */
async function loadSource(root, file, manifest) {
  const path = join(root, SOURCE_ROOT, file);
  if (!existsSync(path)) return { error: `source not found: ${SOURCE_ROOT}${file}`, missing: true };
  const extension = file.split(".").pop().toLowerCase();
  if (!SOURCE_FORMATS.includes(extension)) return { error: `unsupported source format .${extension}` };
  const buffer = await readFile(path);
  const hash = sha(buffer);
  const recordedOutput = Object.entries(manifest.outputs).find(([, entry]) => entry.hash === hash);
  if (recordedOutput) return { error: `source is a copy of the generated file ${recordedOutput[0]}; use the clean original` };
  try {
    const meta = await sharp(buffer).metadata();
    const tagged = [meta.exif, meta.xmp].some((block) => block && block.toString("latin1").includes(MARKER));
    if (tagged) return { error: "source carries the Rangoli Atlas pipeline marker (it is a watermarked derivative); use the clean original" };
  } catch (error) {
    return { error: `unreadable source: ${error.message.split("\n")[0]}` };
  }
  return { file, buffer, hash };
}

/**
 * What needs doing for one design, without writing anything.
 * Output status: create | update | current | conflict.
 */
export async function planDesign(root, design, manifest, { force = false } = {}) {
  const plan = { slug: design.slug, source: design.source?.file, policy: watermarkPolicy(design), outputs: [], error: null };
  if (!design.source?.file) return { ...plan, error: "no source.file in data/designs.json" };
  const main = await loadSource(root, design.source.file, manifest);
  if (main.error) return { ...plan, error: main.error, missing: Boolean(main.missing) };
  plan.sourceHash = main.hash;

  const jobs = Object.entries(derivativePaths(design, await downloadExtension(main.file, main.buffer))).map(([kind, src]) => ({ kind, src, source: main }));
  for (const variant of design.variants ?? []) {
    const loaded = await loadSource(root, variant.source?.file ?? "", manifest);
    if (loaded.error) return { ...plan, error: `colourway "${variant.id}": ${loaded.error}`, missing: Boolean(loaded.missing) };
    jobs.push({ kind: `variant:${variant.id}`, src: variantPath(design, variant), source: loaded });
  }

  for (const { kind, src, source } of jobs) {
    const target = publicPath(root, src);
    const entry = manifest.outputs[src];
    const settings = settingsHash(design, kind);
    let status;
    let reason = "";
    if (!existsSync(target)) status = "create";
    else {
      const hash = sha(await readFile(target));
      if (!entry) [status, reason] = ["conflict", "exists but was not made by this script"];
      else if (entry.hash !== hash) [status, reason] = ["conflict", "was changed after it was generated"];
      else if (entry.sourceHash !== source.hash || entry.settingsHash !== settings || entry.slug !== design.slug) status = "update";
      else status = "current";
      if (status === "conflict" && force) [status, reason] = ["update", `${reason}; overwriting (--force)`];
    }
    plan.outputs.push({ kind, src, status, reason, settings, entry, source });
  }
  return plan;
}

/** Recorded outputs no design expects any more, and unknown files in public/images. */
export async function findStrays(root, manifest, plans) {
  const expected = new Set(plans.flatMap((plan) => plan.outputs.map((output) => output.src)));
  const orphans = Object.keys(manifest.outputs).filter((src) => !expected.has(src));
  const unknown = [];
  const base = join(root, "public", PUBLIC_IMAGE_ROOT);
  if (existsSync(base)) {
    for (const folder of await readdir(base)) {
      if (!(await stat(join(base, folder))).isDirectory()) continue;
      for (const name of await readdir(join(base, folder))) {
        const src = `${PUBLIC_IMAGE_ROOT}${folder}/${name}`;
        if (!manifest.outputs[src] && !expected.has(src)) unknown.push(src);
      }
    }
  }
  return { orphans, unknown };
}

/* ---------------- Rendering ---------------- */

const linear = (channel) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const INK = { light: { hex: "#ffffff", lum: 1 }, dark: { hex: "#241a14", lum: luminance(0x24, 0x1a, 0x14) } };

/** Mean and spread of luminance in a rectangle of RGBA pixels, transparency seen against the site's frame. */
function regionStats({ data, info }, rect) {
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  const x0 = Math.max(0, Math.floor(rect.left));
  const y0 = Math.max(0, Math.floor(rect.top));
  const x1 = Math.min(info.width, Math.ceil(rect.left + rect.width));
  const y1 = Math.min(info.height, Math.ceil(rect.top + rect.height));
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * info.width + x) * 4;
      const a = data[i + 3] / 255;
      const lum = luminance(
        data[i] * a + FRAME.r * (1 - a),
        data[i + 1] * a + FRAME.g * (1 - a),
        data[i + 2] * a + FRAME.b * (1 - a),
      );
      sum += lum;
      sumSq += lum * lum;
      n++;
    }
  }
  const mean = n ? sum / n : 0;
  return { mean, stdev: n ? Math.sqrt(Math.max(0, sumSq / n - mean * mean)) : 0 };
}

/**
 * Size, place and colour the watermark for an image of width × height.
 * Returns the overlay SVG and a description (for reports and tests).
 */
export function planWatermark(pixels, { position, style }, capRatio) {
  const { width, height } = pixels.info;
  const shortSide = Math.min(width, height);
  const fullWidth = (cap) => wordmarkWidth(WATERMARK_TEXT, cap);
  let cap = Math.max(MIN_CAP_PX, Math.round(shortSide * capRatio));
  // Narrow (portrait) images: keep the mark within a share of the width.
  while (cap > MIN_CAP_PX && fullWidth(cap) > width * MAX_TEXT_SHARE) cap--;
  const textWidth = fullWidth(cap);
  const pad = Math.max(Math.round(shortSide * 0.03), Math.round(cap * 1.2));
  const top = height - pad - cap;
  const left = position === "bottom-left" ? pad : position === "bottom-centre" ? (width - textWidth) / 2 : width - pad - textWidth;
  const rect = { left: left - cap * 0.5, top: top - cap * 0.5, width: textWidth + cap, height: cap * 2 };
  const { mean, stdev } = regionStats(pixels, rect);

  const ink = contrast(INK.light.lum, mean) >= contrast(INK.dark.lum, mean) ? INK.light : INK.dark;
  const ratio = contrast(ink.lum, mean);
  const busy = stdev > BUSY_STDEV;
  const lowContrast = ratio < 4;
  const opacity = lowContrast || busy ? OPACITY.lowContrast : OPACITY.base;
  const haloOpacity = style === "plate" ? 0.32 : busy || lowContrast || style === "outline" ? 0.45 : 0.3;
  const stroke = Math.max(cap * STROKE_RATIO, 1.15);
  // The overlay covers only a tile around the mark (room for the halo or
  // plate); the rest of the image is never touched.
  const margin = cap * 2;
  const tileLeft = Math.max(0, Math.floor(left - margin));
  const tileTop = Math.max(0, Math.floor(top - margin));
  const tile = {
    left: tileLeft,
    top: tileTop,
    width: Math.min(width, Math.ceil(left + textWidth + margin)) - tileLeft,
    height: Math.min(height, Math.ceil(top + cap + margin)) - tileTop,
  };
  const svg = watermarkSvg({
    width: tile.width,
    height: tile.height,
    text: WATERMARK_TEXT,
    left: left - tile.left,
    top: top - tile.top,
    capHeight: cap,
    stroke,
    ink: ink.hex,
    halo: ink === INK.light ? "#000000" : "#ffffff",
    opacity,
    haloOpacity,
    style,
  });
  return {
    svg,
    tile,
    info: {
      tile,
      cap,
      textWidth: Math.round(textWidth),
      rect: { left: Math.round(left), top: Math.round(top), width: Math.round(textWidth), height: cap },
      ink: ink === INK.light ? "light" : "dark",
      opacity,
      background: Math.round(mean * 100) / 100,
      contrast: Math.round(ratio * 10) / 10,
      busy,
    },
  };
}

/** Decodes a source to RGBA pixels with its longer side at most `longSide` (vectors: exactly). */
async function decode(buffer, isVector, longSide) {
  let input = sharp(buffer, { animated: false, limitInputPixels: 2 ** 28 });
  const meta = await input.metadata();
  if (isVector) {
    const density = Math.min(2400, (72 * longSide) / Math.max(meta.width, meta.height));
    input = sharp(buffer, { density });
  }
  return input
    .rotate() // apply EXIF orientation, so portrait photos stay portrait
    .resize({ width: longSide, height: longSide, fit: "inside", withoutEnlargement: !isVector })
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
}

const xmlText = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ascii = (text) => text.normalize("NFKD").replace(/[^\x20-\x7e]/g, "");

/** XMP (read by Google Images and photo tools): creator, rights, licence, title. */
function xmpFor(rights, watermarked) {
  return `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/">
<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xmlText(rights.title)}</rdf:li></rdf:Alt></dc:title>
<dc:description><rdf:Alt><rdf:li xml:lang="x-default">${xmlText(rights.description)}</rdf:li></rdf:Alt></dc:description>
<dc:creator><rdf:Seq><rdf:li>${xmlText(rights.creator)}</rdf:li></rdf:Seq></dc:creator>
<dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${xmlText(rights.rights)}</rdf:li></rdf:Alt></dc:rights>
${rights.licenseUrl ? `<xmpRights:WebStatement>${xmlText(rights.licenseUrl)}</xmpRights:WebStatement>` : ""}
<photoshop:Credit>${xmlText(rights.creator)}${watermarked ? ` / ${xmlText(SITE.name)}` : ""}</photoshop:Credit>
<xmp:CreatorTool>${MARKER} v${PIPELINE_VERSION}</xmp:CreatorTool>
</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
}

/**
 * Renders one derivative from the clean source: resize, watermark (if
 * permitted), encode, embed credit metadata. Returns { buffer, width,
 * height, watermark }.
 */
export async function renderDerivative(buffer, design, kind, { extension, sourceFile = design.source.file }) {
  const profile = profileFor(kind);
  const isVector = sourceFile.toLowerCase().endsWith(".svg");
  const pixels = await decode(buffer, isVector, profile.longSide);
  const { width, height } = pixels.info;
  const policy = watermarkPolicy(design);
  const watermark = policy.apply ? planWatermark(pixels, watermarkOptions(design), profile.capRatio) : null;

  if (watermark) {
    // Composite onto the tile alone, then copy it back row by row: libvips'
    // composite can shift untouched pixels by a level or two, and outside
    // the mark the image must stay exactly as rendered from the original.
    const { tile } = watermark;
    const marked = await sharp(pixels.data, { raw: pixels.info })
      .extract(tile)
      .composite([{ input: watermark.svg }])
      .raw()
      .toBuffer();
    const rowBytes = tile.width * 4;
    for (let row = 0; row < tile.height; row++) {
      marked.copy(pixels.data, ((tile.top + row) * width + tile.left) * 4, row * rowBytes, (row + 1) * rowBytes);
    }
  }
  let image = sharp(pixels.data, { raw: pixels.info });
  const rights = rightsFor(design);
  image = image
    .withExif({ IFD0: { Artist: ascii(rights.creator), Copyright: ascii(rights.rights), Software: `${MARKER} v${PIPELINE_VERSION}` } })
    .withXmp(xmpFor(rights, Boolean(watermark)));

  if (extension === "webp") {
    // Lossy WebP with full-resolution chroma keeps thin lines crisp and
    // coloured edges clean; transparency is kept.
    image = image.webp({ quality: 86, alphaQuality: 90, smartSubsample: true, effort: 5 });
  } else if (extension === "png") {
    // Lossless. (No `effort`/`quality`: in sharp those switch PNG to a
    // 256-colour palette, which would shift colours across the whole image.)
    image = image.png({ compressionLevel: 9, adaptiveFiltering: true });
  } else {
    image = image.flatten({ background: FRAME }).jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" });
  }
  return { buffer: await image.toBuffer(), width, height, watermark: watermark?.info ?? null };
}

/* ---------------- Running ---------------- */

/**
 * Plans and (unless dryRun) writes every design's derivatives, in batches
 * of `concurrency`. Returns a report; never throws for a single bad file.
 */
export async function processImages({ root, designs, dryRun = false, force = false, concurrency = 4, only = null, log = () => {} }) {
  const manifest = await readManifest(root);
  const selected = only ? designs.filter((design) => only.includes(design.slug)) : designs;
  const report = { processed: [], current: [], failed: [], notWatermarked: [], written: 0, warnings: [], records: {} };

  for (let start = 0; start < selected.length; start += concurrency) {
    const batch = selected.slice(start, start + concurrency);
    await Promise.all(
      batch.map(async (design) => {
        try {
          const plan = await planDesign(root, design, manifest, { force });
          if (plan.error) {
            report.failed.push({ slug: design.slug, reason: plan.error, missing: Boolean(plan.missing) });
            log(`✖ ${design.slug}: ${plan.error}`);
            return;
          }
          if (!plan.policy.apply) report.notWatermarked.push({ slug: design.slug, reason: plan.policy.reason });
          const conflicts = plan.outputs.filter((output) => output.status === "conflict");
          if (conflicts.length) {
            const reason = conflicts.map((output) => `${output.src} ${output.reason}`).join("; ");
            report.failed.push({ slug: design.slug, reason: `${reason} (not overwritten; use --force to replace)` });
            log(`✖ ${design.slug}: ${reason}`);
            return;
          }
          const work = plan.outputs.filter((output) => output.status === "create" || output.status === "update");
          const record = {};
          for (const output of plan.outputs) {
            if (output.status === "current") record[output.kind] = { src: output.src, width: output.entry.width, height: output.entry.height };
          }
          if (!work.length) {
            report.current.push(design.slug);
            report.records[design.slug] = record;
            return;
          }
          if (dryRun) {
            report.processed.push({ slug: design.slug, outputs: work.map((output) => `${output.status} ${output.src}`) });
            log(`• ${design.slug}: would ${work.map((output) => `${output.status} ${output.src}`).join(", ")}`);
            return;
          }
          for (const output of work) {
            const extension = output.src.split(".").pop();
            const result = await renderDerivative(output.source.buffer, design, output.kind, { extension, sourceFile: output.source.file });
            await writeAtomic(publicPath(root, output.src), result.buffer);
            manifest.outputs[output.src] = {
              slug: design.slug,
              source: output.source.file,
              sourceHash: output.source.hash,
              settingsHash: output.settings,
              hash: sha(result.buffer),
              width: result.width,
              height: result.height,
              watermarked: Boolean(result.watermark),
            };
            record[output.kind] = { src: output.src, width: result.width, height: result.height };
            report.written++;
            if (result.watermark?.busy) {
              report.warnings.push(`${output.src}: detail under the watermark (${result.watermark.contrast}:1 contrast); consider source.watermark.position or style "outline"/"plate"`);
            }
          }
          report.processed.push({ slug: design.slug, outputs: work.map((output) => `${output.status} ${output.src}`) });
          report.records[design.slug] = record;
          log(`✔ ${design.slug}: ${work.map((output) => output.src).join(", ")}${plan.policy.apply ? "" : " (not watermarked)"}`);
        } catch (error) {
          report.failed.push({ slug: design.slug, reason: error.message.split("\n")[0] });
          log(`✖ ${design.slug}: ${error.message.split("\n")[0]}`);
        }
      }),
    );
    // Save progress after each batch, so an interrupted run loses little.
    if (!dryRun && report.written) await writeManifest(root, manifest);
  }
  return { report, manifest };
}

/** Removes recorded outputs no design uses (only files whose hash still matches the manifest). */
export async function pruneOrphans(root, manifest, orphans, { dryRun }) {
  const removed = [];
  for (const src of orphans) {
    const file = publicPath(root, src);
    if (existsSync(file) && sha(await readFile(file)) !== manifest.outputs[src].hash) continue;
    if (!dryRun) {
      if (existsSync(file)) await unlink(file);
      delete manifest.outputs[src];
    }
    removed.push(src);
  }
  if (!dryRun && removed.length) await writeManifest(root, manifest);
  return removed;
}

/**
 * Applies generated paths and sizes to design records (artwork keeps its
 * alt text). Returns true if anything changed.
 */
export function applyRecords(designs, records) {
  let changed = false;
  for (const design of designs) {
    const record = records[design.slug];
    if (!record?.main || !record.thumbnail || !record.download) continue;
    const next = {
      artwork: { ...record.main, alt: design.artwork.alt },
      thumbnail: record.thumbnail,
      download: record.download,
    };
    if (design.variants?.length) {
      next.variants = design.variants.map((variant) => ({ ...variant, image: record[`variant:${variant.id}`] ?? variant.image }));
    }
    for (const [key, value] of Object.entries(next)) {
      if (JSON.stringify(design[key]) !== JSON.stringify(value)) {
        design[key] = value;
        changed = true;
      }
    }
  }
  return changed;
}
