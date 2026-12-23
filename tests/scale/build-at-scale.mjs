/**
 * Builds a copy of the site with a larger, synthetic catalogue and reports
 * build time and page weights. The real /data is never touched.
 *
 *   node tests/scale/build-at-scale.mjs 100 500
 *
 * Each size gets its own copy in .scale-builds/ (git-ignored). The copies have
 * no lockfile, so Next.js treats this project as the root and resolves the
 * real node_modules from here (Turbopack won't follow a linked node_modules
 * outside its root). Synthetic designs reuse the existing artwork files and
 * are spread over all four styles: dot-grid kolams (with and without guides
 * missing) and freehand colour rangoli with no grid at all, so both kinds of
 * record are exercised. Pass --keep to leave the copies for `next start`.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { syntheticDesigns } from "./synthetic.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const sizes = process.argv.slice(2).filter((arg) => /^\d+$/.test(arg)).map(Number);
const keep = process.argv.includes("--keep");
if (sizes.length === 0) sizes.push(100, 500);

const SKIP = new Set(["node_modules", ".next", ".git", "tests", ".scale-builds", "package-lock.json"]);
const read = (dir, name) => JSON.parse(readFileSync(join(dir, "data", `${name}.json`), "utf8"));

function dirSize(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    total += entry.isDirectory() ? dirSize(path) : statSync(path).size;
  }
  return total;
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;
const results = [];

for (const count of sizes) {
  const dir = join(ROOT, ".scale-builds", String(count));
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(ROOT)) {
    if (!SKIP.has(entry)) cpSync(join(ROOT, entry), join(dir, entry), { recursive: true });
  }

  const real = read(dir, "designs");
  const synthetic = syntheticDesigns(real, count, read(dir, "occasions"));
  // Each design has its own generated images named after its slug, so copy
  // the reused images (main, card thumbnail, download, colourways) under the
  // synthetic names. The build doesn't run the validator, so the image
  // manifest needn't know about them.
  const rename = (src, from, to) => {
    const next = src.replace(`/${from}`, `/${to}`);
    cpSync(join(dir, "public", src), join(dir, "public", next));
    return next;
  };
  for (const design of synthetic) {
    const from = real.find((item) => item.artwork.src === design.artwork.src)?.slug;
    if (!from) throw new Error(`no real design behind ${design.slug}`);
    design.artwork = { ...design.artwork, src: rename(design.artwork.src, from, design.slug) };
    design.thumbnail = { ...design.thumbnail, src: rename(design.thumbnail.src, from, design.slug) };
    design.download = { ...design.download, src: rename(design.download.src, from, design.slug) };
    design.source = { ...design.source, file: design.source.file.replace(`/${from}`, `/${design.slug}`) };
    if (design.variants) {
      design.variants = design.variants.map((variant) => ({ ...variant, image: { ...variant.image, src: rename(variant.image.src, from, design.slug) } }));
    }
  }
  const designs = [...real, ...synthetic];
  writeFileSync(join(dir, "data", "designs.json"), JSON.stringify(designs, null, 2));

  const started = Date.now();
  try {
    execFileSync(process.execPath, [join(ROOT, "node_modules/next/dist/bin/next"), "build"], { cwd: dir, stdio: "pipe" });
  } catch (error) {
    console.error(String(error.stdout), String(error.stderr));
    throw new Error(`build with ${count} designs failed`);
  }
  const seconds = (Date.now() - started) / 1000;

  const app = join(dir, ".next/server/app");
  // Raw / gzipped size of a prerendered page (gzip is roughly what is sent).
  const html = (path) => {
    const file = join(app, `${path}.html`);
    if (!existsSync(file)) return "none";
    const body = readFileSync(file);
    return `${kb(body.length)} / ${kb(gzipSync(body).length)} gz`;
  };
  const pages = readdirSync(join(app, "kolam")).filter((file) => file.endsWith(".html")).length;
  const row = {
    designs: designs.length,
    "build (s)": seconds.toFixed(0),
    "design pages": pages,
    "/designs HTML": html("designs"),
    "/favourites HTML": html("favourites"),
    "/categories/sikku-kolam HTML": html("categories/sikku-kolam"),
    "/collections/beginner HTML": html("collections/beginner"),
    "design page HTML": html(`kolam/${real[0].slug}`),
    "client JS (all chunks)": kb(dirSize(join(dir, ".next/static/chunks"))),
    dir,
  };
  results.push(row);
  console.log(JSON.stringify(row));
  if (!keep) rmSync(dir, { recursive: true, force: true });
}
if (!keep) rmSync(join(ROOT, ".scale-builds"), { recursive: true, force: true });

console.table(results.map(({ dir, ...row }) => row));
