/**
 * Builds the public, watermarked images from the clean originals.
 *
 *   npm run images:process                 create or update what changed
 *   npm run images:process -- --dry-run    show what would happen; write nothing
 *   npm run images:process -- --only=nine-dot-knot,woven-twenty
 *   npm run images:process -- --force      also replace public files that were
 *                                          edited by hand or not made by this script
 *   npm run images:process -- --prune      delete generated files no design uses
 *   npm run images:process -- --concurrency=2
 *
 * Reads assets/source-images/<kolams|rangolis|festivals>/…, writes
 * public/images/…, records every file in assets/image-manifest.json and
 * updates artwork/thumbnail/download in data/designs.json. See
 * data/README.md ("Images and watermarks") for the rules.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { applyRecords, findStrays, planDesign, processImages, pruneOrphans, readManifest } from "./images/pipeline.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1];
const known = /^--(dry-run|force|prune|only=.+|concurrency=\d+)$/;
const unknown = args.filter((arg) => !known.test(arg));
if (unknown.length) {
  console.error(`Unknown option(s): ${unknown.join(" ")}\nOptions: --dry-run --force --prune --only=slug,slug --concurrency=N`);
  process.exit(2);
}

const dryRun = flag("dry-run");
const designsFile = `${ROOT}data/designs.json`;
const designs = JSON.parse(await readFile(designsFile, "utf8"));
const only = value("only")?.split(",").filter(Boolean) ?? null;
if (only) {
  const missing = only.filter((slug) => !designs.some((design) => design.slug === slug));
  if (missing.length) {
    console.error(`No design with slug: ${missing.join(", ")}`);
    process.exit(2);
  }
}

console.log(`${dryRun ? "Dry run: nothing will be written.\n" : ""}Processing ${only?.length ?? designs.length} design(s)…`);
const started = Date.now();
const { report, manifest } = await processImages({
  root: ROOT,
  designs,
  dryRun,
  force: flag("force"),
  concurrency: Math.max(1, Number(value("concurrency") ?? 4)),
  only,
  log: (line) => console.log(`  ${line}`),
});

if (!dryRun && applyRecords(designs, report.records)) {
  await writeFile(designsFile, `${JSON.stringify(designs, null, 2)}\n`);
  console.log("\nUpdated image paths and sizes in data/designs.json.");
}

// Strays: generated files no design uses, and files nobody generated.
if (!only) {
  const plans = await Promise.all(designs.map((design) => planDesign(ROOT, design, manifest)));
  const { orphans, unknown: strangers } = await findStrays(ROOT, manifest, plans);
  if (orphans.length) {
    if (flag("prune")) {
      const removed = await pruneOrphans(ROOT, manifest, orphans, { dryRun });
      console.log(`\n${dryRun ? "Would remove" : "Removed"} ${removed.length} generated file(s) no design uses.`);
    } else {
      console.log(`\n${orphans.length} generated file(s) no design uses (remove with --prune):\n  ${orphans.join("\n  ")}`);
    }
  }
  if (strangers.length) console.log(`\nFiles in public/images not made by this script (not used by pages):\n  ${strangers.join("\n  ")}`);
}

const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(`
Summary${dryRun ? " (dry run)" : ""}
  ${dryRun ? "would process" : "processed"}: ${report.processed.length} design(s)${dryRun ? "" : `, ${report.written} file(s) written`}
  skipped (already up to date): ${report.current.length}
  failed: ${report.failed.length}${report.failed.filter((item) => item.missing).length ? ` (${report.failed.filter((item) => item.missing).length} missing source file(s))` : ""}
  not watermarked (ownership or licence): ${report.notWatermarked.length}
  time: ${seconds}s`);
for (const item of report.notWatermarked) console.log(`  · ${item.slug}: ${item.reason}`);
if (report.warnings.length) console.log(`\nCheck these:\n  ${report.warnings.join("\n  ")}`);
if (report.failed.length) {
  console.log(`\nFailed:\n${report.failed.map((item) => `  ${item.slug}: ${item.reason}`).join("\n")}`);
  process.exit(1);
}
