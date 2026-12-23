/**
 * Image pipeline and watermark (scripts/images/): placement, contrast,
 * shapes, transparency, ownership rules, idempotency and safety.
 * Run with `npm test`. WATERMARK_SHEET=<file.png> also writes a contact
 * sheet of every fixture's main image and corner, for a visual check.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { watermarkPolicy } from "../lib/artwork.js";
import { OUTPUTS, processImages, readManifest, renderDerivative } from "../scripts/images/pipeline.mjs";
import { makeFixtures } from "./watermark/fixtures.mjs";

const sharp = createRequire(new URL("../package.json", import.meta.url))("sharp");
sharp.cache(false);

const dir = mkdtempSync(join(tmpdir(), "rangoli-watermark-"));
const root = `${dir}/`;
let fixtures;
let designs;
let firstRun;
let originalHashes;
const sha = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
after(async () => {
  if (process.env.WATERMARK_SHEET) await contactSheet(process.env.WATERMARK_SHEET);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
});

const file = (src) => `${root}public${src}`;
const raw = async (input) => sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

/** Mean absolute RGBA difference inside and outside a rectangle. */
function diffAround(a, b, rect, margin) {
  let inside = 0;
  let inN = 0;
  let outside = 0;
  let outN = 0;
  const { width, height } = a.info;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const d = (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) + Math.abs(a.data[i + 3] - b.data[i + 3])) / 4;
      const near = x >= rect.left - margin && x <= rect.left + rect.width + margin && y >= rect.top - margin && y <= rect.top + rect.height + margin;
      const core = x >= rect.left && x <= rect.left + rect.width && y >= rect.top && y <= rect.top + rect.height;
      if (core) [inside, inN] = [inside + d, inN + 1];
      else if (!near) [outside, outN] = [outside + d, outN + 1];
    }
  }
  return { inside: inside / inN, outside: outside / outN };
}

before(async () => {
  fixtures = await makeFixtures(root);
  designs = fixtures.map((fixture) => fixture.design);
  originalHashes = designs.map((design) => sha(`${root}assets/source-images/${design.source.file}`));
});

describe("ownership and licences", () => {
  it("watermarks owned artwork, and others' only with recorded permission", () => {
    const owned = { credit: { author: "Rangoli Atlas", license: "original" } };
    assert.equal(watermarkPolicy(owned).apply, true);
    assert.equal(watermarkPolicy({ credit: { ...owned.credit, watermark: false } }).apply, false);
    assert.equal(watermarkPolicy({ credit: { author: "An artist", license: "CC-BY-4.0" } }).apply, false);
    assert.equal(watermarkPolicy({ credit: { author: "An artist", license: "original" } }).apply, false);
    assert.equal(watermarkPolicy({ credit: { author: "An artist", license: "CC-BY-4.0", watermark: true } }).apply, true);
    assert.equal(watermarkPolicy({ credit: { author: "An artist", license: "CC-BY-ND-4.0", watermark: true } }).apply, false);
  });
});

describe("dry run", () => {
  it("reports the work and writes nothing", async () => {
    const { report } = await processImages({ root, designs, dryRun: true });
    assert.equal(report.processed.length, designs.length);
    assert.equal(report.failed.length, 0);
    assert.equal(existsSync(`${root}public/images`), false);
    assert.equal(existsSync(`${root}assets/image-manifest.json`), false);
  });
});

describe("a full run over every kind of artwork", () => {
  before(async () => {
    firstRun = await processImages({ root, designs, concurrency: 3 });
  });

  it("processes every fixture, in batches, without failures", () => {
    assert.deepEqual(firstRun.report.failed, []);
    assert.equal(firstRun.report.processed.length, designs.length);
    assert.equal(firstRun.report.written, designs.length * 3);
    assert.deepEqual(firstRun.report.notWatermarked.map((item) => item.slug), ["third-party-flower"]);
  });

  it("never modifies the originals", () => {
    assert.deepEqual(designs.map((design) => sha(`${root}assets/source-images/${design.source.file}`)), originalHashes);
  });

  it("keeps each image's shape and never enlarges rasters", async () => {
    for (const { design, expect } of fixtures) {
      const record = firstRun.report.records[design.slug];
      const sourceMeta = await sharp(`${root}assets/source-images/${design.source.file}`).metadata();
      const sourceRatio = sourceMeta.width / sourceMeta.height;
      for (const kind of ["main", "thumbnail", "download"]) {
        const meta = await sharp(file(record[kind].src)).metadata();
        assert.equal(meta.width, record[kind].width, `${design.slug} ${kind} width recorded`);
        assert.ok(Math.abs(meta.width / meta.height - sourceRatio) < 0.01, `${design.slug} ${kind} keeps its shape`);
        assert.ok(Math.max(meta.width, meta.height) <= OUTPUTS[kind].longSide);
      }
      const main = record.main;
      const shape = main.width === main.height ? "square" : main.width > main.height ? "landscape" : "portrait";
      assert.equal(shape, expect.shape, `${design.slug} shape`);
      if (expect.mainLong) assert.equal(Math.max(main.width, main.height), expect.mainLong, `${design.slug} size`);
      assert.ok(record.download.src.endsWith(`.${expect.download}`), `${design.slug} download format`);
      assert.equal((await sharp(file(main.src)).metadata()).format, "webp");
    }
  });

  it("keeps transparency where the original has it", async () => {
    for (const { design, expect } of fixtures.filter((fixture) => fixture.expect.alpha)) {
      for (const kind of ["main", "thumbnail", "download"]) {
        const pixels = await raw(file(firstRun.report.records[design.slug][kind].src));
        assert.equal(pixels.data[3], 0, `${design.slug} ${kind}: top-left corner still transparent`);
      }
      assert.ok(expect.alpha);
    }
  });

  it("places a readable mark in the corner and leaves the rest of the design untouched", async () => {
    for (const { design, expect } of fixtures.filter((fixture) => fixture.expect.watermarked !== false)) {
      const source = readFileSync(`${root}assets/source-images/${design.source.file}`);
      // Lossless output for an exact comparison, with and without the mark.
      const marked = await renderDerivative(source, design, "main", { extension: "png" });
      const clean = await renderDerivative(source, { ...design, credit: { ...design.credit, watermark: false } }, "main", { extension: "png" });
      const info = marked.watermark;
      const { rect } = info;
      // Bottom-right, inside the image, with padding.
      assert.ok(rect.left + rect.width < marked.width && rect.top + rect.height < marked.height, `${design.slug} inside`);
      assert.ok(rect.left > marked.width / 2 && rect.top > marked.height * 0.8, `${design.slug} bottom-right`);
      // Small: under half the width, letters ~1.5% of the short side (at least 10 px).
      assert.ok(rect.width <= marked.width * 0.45, `${design.slug} width ${rect.width}/${marked.width}`);
      assert.ok(info.cap >= 10 && info.cap <= Math.min(marked.width, marked.height) * 0.03, `${design.slug} cap ${info.cap}`);
      // Subtle: semi-transparent, but legible against its background.
      assert.ok(info.opacity >= 0.45 && info.opacity <= 0.6, `${design.slug} opacity ${info.opacity}`);
      assert.ok(info.contrast >= 3, `${design.slug} contrast ${info.contrast}`);
      if (expect.ink) assert.equal(info.ink, expect.ink, `${design.slug} ink colour`);
      if (expect.busy) assert.equal(info.busy, true, `${design.slug} detail under the mark is detected`);
      // Pixels change only in the small tile around the mark.
      const { tile } = info;
      assert.ok(tile.width * tile.height < marked.width * marked.height * 0.05, `${design.slug} tile is small`);
      const diff = diffAround(await raw(marked.buffer), await raw(clean.buffer), rect, Math.max(rect.left - tile.left, tile.left + tile.width - rect.left - rect.width, rect.top - tile.top, tile.top + tile.height - rect.top - rect.height));
      assert.ok(diff.inside > 2, `${design.slug} mark visible (${diff.inside.toFixed(2)})`);
      assert.equal(diff.outside, 0, `${design.slug} nothing outside the tile changed`);
    }
  });

  it("publishes third-party artwork without permission unaltered (resized only)", async () => {
    const design = designs.find((item) => item.slug === "third-party-flower");
    const source = readFileSync(`${root}assets/source-images/${design.source.file}`);
    const result = await renderDerivative(source, design, "main", { extension: "png" });
    assert.equal(result.watermark, null);
    // Same visible colour as the original (premultiplied by alpha; partly
    // transparent edges may round by a few levels).
    const original = await raw(source);
    const output = await raw(result.buffer);
    let max = 0;
    for (let i = 0; i < original.data.length; i += 4) {
      for (let k = 0; k < 3; k++) max = Math.max(max, Math.abs(original.data[i + k] * original.data[i + 3] - output.data[i + k] * output.data[i + 3]) / 255);
      max = Math.max(max, Math.abs(original.data[i + 3] - output.data[i + 3]));
    }
    assert.ok(max <= 6, `no mark, no visible change (max difference ${max.toFixed(1)} of 255)`);
  });

  it("supports bottom-left and bottom-centre placement", async () => {
    const base = designs.find((item) => item.slug === "ivory-kolam");
    const source = readFileSync(`${root}assets/source-images/${base.source.file}`);
    const at = async (position) => (await renderDerivative(source, { ...base, source: { ...base.source, watermark: { position } } }, "main", { extension: "png" })).watermark.rect;
    const [left, centre, right] = await Promise.all(["bottom-left", "bottom-centre", "bottom-right"].map(at));
    assert.ok(left.left < 100);
    assert.ok(Math.abs(centre.left + centre.width / 2 - 800) <= 1);
    assert.ok(right.left > 800);
    assert.equal(left.top, right.top);
  });

  it("embeds the creator, rights and the pipeline marker in the file", async () => {
    const meta = await sharp(file(firstRun.report.records["white-kolam"].main.src)).metadata();
    const xmp = meta.xmp.toString();
    assert.match(xmp, /<dc:creator><rdf:Seq><rdf:li>Rangoli Atlas<\/rdf:li>/);
    assert.match(xmp, /© 2026 Rangoli Atlas/);
    assert.match(xmp, /Rangoli Atlas image pipeline/);
    const thirdParty = (await sharp(file(firstRun.report.records["third-party-flower"].main.src)).metadata()).xmp.toString();
    assert.match(thirdParty, /Test artist, licensed under CC BY 4.0/);
  });
});

describe("re-running", () => {
  it("is idempotent: a second run writes nothing and changes no file", async () => {
    const before = Object.fromEntries(Object.values(firstRun.report.records).flatMap((record) => Object.values(record)).map(({ src }) => [src, readFileSync(file(src))]));
    const { report } = await processImages({ root, designs });
    assert.equal(report.written, 0);
    assert.equal(report.current.length, designs.length);
    for (const [src, bytes] of Object.entries(before)) assert.ok(readFileSync(file(src)).equals(bytes), src);
  });

  it("regenerates from the clean original when settings change: never a second watermark", async () => {
    const moved = designs.map((design) => (design.slug === "dark-ground" ? { ...design, source: { ...design.source, watermark: { position: "bottom-left" } } } : design));
    const { report } = await processImages({ root, designs: moved });
    assert.equal(report.written, 3);
    const source = readFileSync(`${root}assets/source-images/kolams/dark-ground.png`);
    const fresh = await renderDerivative(source, moved.find((d) => d.slug === "dark-ground"), "download", { extension: "png" });
    assert.ok((await raw(file("/images/kolams/dark-ground-print.png"))).data.equals((await raw(fresh.buffer)).data), "same as one render from the original");
    await processImages({ root, designs }); // back to the default
  });

  it("refuses to use a watermarked derivative as a source", async () => {
    copyFileSync(file("/images/kolams/white-kolam.webp"), `${root}assets/source-images/kolams/white-kolam-copy.webp`);
    const copy = { ...designs[0], slug: "white-kolam-copy", source: { file: "kolams/white-kolam-copy.webp" } };
    const { report } = await processImages({ root, designs: [copy] });
    assert.match(report.failed[0].reason, /copy of the generated file|pipeline marker/);
    // Re-encoded (so the bytes differ) but still carrying the marker.
    await sharp(file("/images/kolams/white-kolam-print.jpg")).keepMetadata().jpeg({ quality: 70 }).toFile(`${root}assets/source-images/kolams/white-kolam-copy.jpg`);
    const reencoded = { ...copy, source: { file: "kolams/white-kolam-copy.jpg" } };
    assert.match((await processImages({ root, designs: [reencoded] })).report.failed[0].reason, /pipeline marker/);
  });

  it("protects public files changed by hand, unless forced", async () => {
    const target = file("/images/thumbnails/tall-border.webp");
    writeFileSync(target, "edited by hand");
    const { report } = await processImages({ root, designs });
    assert.match(report.failed.find((item) => item.slug === "tall-border").reason, /changed after it was generated.*not overwritten/);
    assert.equal(readFileSync(target, "utf8"), "edited by hand");
    const forced = await processImages({ root, designs, force: true });
    assert.equal(forced.report.failed.length, 0);
    assert.equal((await sharp(target).metadata()).format, "webp");
  });

  it("reports missing and unreadable originals, and still processes the rest", async () => {
    writeFileSync(`${root}assets/source-images/rangolis/broken.png`, "not an image");
    const broken = { ...designs[1], slug: "broken", source: { file: "rangolis/broken.png" } };
    const missing = { ...designs[1], slug: "missing", source: { file: "rangolis/missing.png" } };
    const { report } = await processImages({ root, designs: [...designs, broken, missing] });
    const reasons = Object.fromEntries(report.failed.map((item) => [item.slug, item]));
    assert.match(reasons.broken.reason, /unreadable source/);
    assert.equal(reasons.missing.missing, true);
    assert.equal(report.current.length, designs.length);
    const manifest = await readManifest(root);
    assert.ok(!Object.keys(manifest.outputs).some((src) => src.includes("broken") || src.includes("missing")));
  });
});

async function contactSheet(out) {
  {
    const tiles = [];
    for (const { design } of fixtures) {
      const src = file(`${firstRun.report.records[design.slug].main.src}`);
      const meta = await sharp(src).metadata();
      const frame = { r: 0xef, g: 0xe6, b: 0xd6 };
      tiles.push(await sharp(src).flatten({ background: frame }).resize(360, 360, { fit: "contain", background: "#666" }).png().toBuffer());
      const cw = Math.round(meta.width * 0.5);
      const ch = Math.round(meta.height * 0.12);
      tiles.push(await sharp(src).extract({ left: meta.width - cw, top: meta.height - ch, width: cw, height: ch }).flatten({ background: frame }).resize(720, 360, { fit: "contain", background: "#666" }).png().toBuffer());
    }
    await sharp({ create: { width: 1090, height: (tiles.length / 2) * 370, channels: 3, background: "#444" } })
      .composite(tiles.map((tile, i) => ({ input: tile, left: i % 2 ? 368 : 0, top: Math.floor(i / 2) * 370 })))
      .png()
      .toFile(out);
  }
}
