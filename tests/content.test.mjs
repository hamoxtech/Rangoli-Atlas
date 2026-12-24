/**
 * Content validation (lib/validate-data.js + scripts/validate-content.mjs):
 * bad records fail with a clear message, and optional information can be
 * left out without errors. Run with `npm test`.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, it } from "node:test";
import { cardImage, downloadFor, imageFormat } from "../lib/artwork.js";
import { validateContent } from "../lib/validate-data.js";
import { processImages } from "../scripts/images/pipeline.mjs";
import { checkAssets, loadContent } from "../scripts/validate-content.mjs";

const real = loadContent();
const clone = () => structuredClone(real);

/** Runs validateContent on a modified copy; returns the error text ("" if valid). */
function errorsAfter(change) {
  const content = clone();
  change(content);
  try {
    validateContent(content);
    return "";
  } catch (error) {
    return error.message;
  }
}

/** A colour rangoli as an artist might submit it: a photo, no dot grid. */
const colourRangoli = (overrides = {}) => ({
  slug: "lotus-diya-rangoli",
  title: "Lotus and diya rangoli",
  category: "colour-rangoli",
  occasions: ["diwali"],
  tags: ["lotus", "diya"],
  difficulty: "intermediate",
  grid: null,
  artworkType: "photograph",
  source: { file: "rangolis/lotus-diya-rangoli.jpg" },
  artwork: { src: "/images/rangolis/lotus-diya-rangoli.webp", width: 400, height: 400, alt: "A pink lotus ringed by yellow petals and four lamps" },
  thumbnail: { src: "/images/thumbnails/lotus-diya-rangoli.webp", width: 400, height: 400 },
  download: { src: "/images/rangolis/lotus-diya-rangoli-print.jpg", width: 400, height: 400 },
  description: "A lotus at the centre with four lamps around it, filled with coloured powder.",
  credit: { author: "Test artist", license: "CC-BY-4.0" },
  addedOn: "2026-11-01",
  palette: "colour",
  ...overrides,
});

describe("the real content", () => {
  it("passes every check, including the files on disk", async () => {
    validateContent(real);
    const { errors } = await checkAssets(real);
    assert.deepEqual(errors, []);
  });
});

describe("design records", () => {
  const cases = [
    ["duplicate slug", (c) => c.designs.push({ ...c.designs[0], title: "Another" }), /duplicate slug/],
    ["collection part that doesn't exist", (c) => (c.collections[0].subgroups = [{ occasion: "holi-party" }]), /unknown occasion "holi-party"/],
    ["collection part of two kinds", (c) => (c.collections[0].subgroups = [{ occasion: "pongal", category: "sikku-kolam" }]), /needs exactly one of occasion, category, collection/],
    ["collection containing itself", (c) => (c.collections[0].subgroups = [{ collection: c.collections[0].slug }]), /can't contain itself/],
    ["home beginner pick that is a rangoli", (c) => (c.home.beginner.designs = [c.designs.find((x) => x.category === "colour-rangoli" && x.difficulty === "beginner").slug]), /is not a kolam/],
    ["home beginner pick that is advanced", (c) => (c.home.beginner.designs = [c.designs.find((x) => x.difficulty === "advanced").slug]), /not beginner/],
    ["home guide without a guide", (c) => (c.home.guide = c.designs.find((x) => !x.grid).slug), /has no step-by-step guide/],
    ["series day listed twice", (c) => { const s = c.collections.find((x) => x.series); s.designs[1] = s.designs[0]; }, /listed for two days/],
    ["series day with an unknown design", (c) => { c.collections.find((x) => x.series).designs[4] = "no-such-kolam"; }, /day 5 is an unknown design "no-such-kolam"/],
    ["series with more designs than days", (c) => { c.collections.find((x) => x.series).series.length = 10; }, /30 designs for 10 days/],
    ["series chapters with a gap", (c) => { c.collections.find((x) => x.series).series.chapters[1].from = 7; }, /should start at day 6/],
    ["series season with a bad date", (c) => { c.collections.find((x) => x.series).series.seasons = [{ name: "Margazhi", start: "16 Dec", end: "2027-01-13" }]; }, /YYYY-MM-DD/],
    ["series cover outside the series", (c) => { c.collections.find((x) => x.series).cover = c.designs.find((x) => !c.collections.find((x) => x.series).designs.includes(x.slug)).slug; }, /is not in this collection/],
    ["home seasonal pointing at a non-series", (c) => (c.home.seasonal.collection = "beginner"), /is not a series/],
    ["collection tag badly written", (c) => (c.collections[0].match = { tag: "Floating Flowers" }), /tag must be lowercase/],
    ["missing title", (c) => (c.designs[0].title = ""), /title is required/],
    ["missing description", (c) => delete c.designs[0].description, /description is required/],
    ["unknown category", (c) => (c.designs[0].category = "kolams"), /unknown category "kolams"/],
    ["unknown occasion", (c) => c.designs[0].occasions.push("holi-party"), /unknown occasion/],
    ["unsupported difficulty", (c) => (c.designs[0].difficulty = "easy"), /difficulty must be one of/],
    ["badly written tag", (c) => (c.designs[0].tags = ["Single Line"]), /tag "Single Line"/],
    ["duplicate tag", (c) => (c.designs[0].tags = ["a", "a"]), /duplicate tags/],
    ["misspelt field", (c) => (c.designs[0].ocasions = []), /unknown field "ocasions"/],
    ["no original image", (c) => delete c.designs[0].source, /source.file is required/],
    ["original outside the source folders", (c) => (c.designs[0].source.file = "public/nine-dot-knot.svg"), /folder one of kolams, rangolis, festivals/],
    ["original not named after the design", (c) => (c.designs[0].source.file = "kolams/image1.svg"), /must start with the slug/],
    ["unsupported original format", (c) => (c.designs[0].source.file = "kolams/nine-dot-knot.psd"), /source.file must be one of/],
    ["unknown watermark position", (c) => (c.designs[0].source.watermark = { position: "top-right" }), /position must be one of/],
    ["unknown watermark style", (c) => (c.designs[0].source.watermark = { style: "diagonal" }), /style must be one of/],
    ["watermark permission not a yes/no", (c) => (c.designs[0].credit.watermark = "yes"), /credit.watermark must be true/],
    ["artwork not the generated image", (c) => (c.designs[0].artwork.src = "/artwork/designs/nine-dot-knot.svg"), /must be \/images\/kolams\/nine-dot-knot.webp/],
    ["thumbnail missing", (c) => delete c.designs[0].thumbnail, /thumbnail.src is required/],
    ["no artwork type", (c) => delete c.designs[0].artworkType, /artworkType must be one of/],
    ["unknown artwork type", (c) => (c.designs[0].artworkType = "ai"), /artworkType must be one of/],
    ["empty colourway list", (c) => (c.designs[0].variants = []), /variants must be a list/],
    ["colourway from another design's original", (c) => (c.designs[0].variants = [{ id: "gold", label: "Gold", source: { file: "kolams/other-gold.svg" }, image: { src: `/images/kolams/${c.designs[0].slug}-gold.webp`, width: 1600, height: 1600 } }]), /must be in the same folder as the design's original/],
    ["colourway image not the generated path", (c) => (c.designs[0].variants = [{ id: "gold", label: "Gold", source: { file: `kolams/${c.designs[0].slug}-gold.svg` }, image: { src: "/images/kolams/gold.webp", width: 1600, height: 1600 } }]), /variants\[0\]\.image/],
    ["colourway without a label", (c) => (c.designs[0].variants = [{ id: "gold", label: "", source: { file: `kolams/${c.designs[0].slug}-gold.svg` }, image: { src: `/images/kolams/${c.designs[0].slug}-gold.webp`, width: 1600, height: 1600 } }]), /label is required/],
    ["artwork shared by two designs", (c) => (c.designs[1].artwork = { ...c.designs[0].artwork }), /already used by|must be \/images/],
    ["missing alt text", (c) => (c.designs[0].artwork.alt = " "), /alt is required/],
    ["grid dots not a number", (c) => (c.designs[0].grid.dots = "nine"), /grid.dots must be a positive integer/],
    ["grid wider than its dot count", (c) => (c.designs[0].grid.size = 99), /can't exceed/],
    ["loops on a freehand design", (c) => c.designs.push(colourRangoli({ loops: 1 })), /loops describes a dot-grid kolam/],
    ["bad colour value", (c) => c.designs.push(colourRangoli({ colours: [{ name: "Pink", hex: "pink" }] })), /colours\[0\]/],
    ["unknown shape", (c) => c.designs.push(colourRangoli({ shape: "oval" })), /shape must be one of/],
    ["unknown licence", (c) => (c.designs[0].credit.license = "all-rights-reserved"), /credit.license/],
    ["impossible date", (c) => (c.designs[0].addedOn = "2026-02-31x"), /addedOn/],
    ["unverified drawing time", (c) => (c.designs[0].drawingTime = { minutes: 10 }), /verifiedBy/],
    ["guide for a freehand design", (c) => {
      c.designs.push(colourRangoli());
      c.guides["lotus-diya-rangoli"] = structuredClone(Object.values(c.guides)[0]);
    }, /known dot grid/],
  ];
  for (const [name, change, expected] of cases) {
    it(`rejects ${name}`, () => assert.match(errorsAfter(change), expected));
  }

  it("accepts a colour rangoli with no grid, and with every optional field", () => {
    assert.equal(errorsAfter((c) => c.designs.push(colourRangoli())), "");
    const full = colourRangoli({
      source: { file: "rangolis/lotus-diya-rangoli.jpg", watermark: { position: "bottom-left", style: "plate" } },
      colours: [{ name: "Lotus pink", hex: "#d94f7c" }, { name: "Marigold", hex: "#f2a516" }],
      shape: "circular",
      motifs: ["floral", "lamp"],
      regions: ["maharashtra"],
      featured: true,
      variants: [{ id: "night", label: "Night blues", source: { file: "rangolis/lotus-diya-rangoli-night.jpg" }, colours: [{ name: "Indigo", hex: "#2e3a87" }], image: { src: "/images/rangolis/lotus-diya-rangoli-night.webp", width: 400, height: 400 } }],
    });
    assert.equal(errorsAfter((c) => c.designs.push(full)), "");
  });
});

describe("files on disk", () => {
  const dir = mkdtempSync(join(tmpdir(), "rangoli-assets-"));
  const root = `${dir}/`;
  after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const sharp = createRequire(new URL("../package.json", import.meta.url))("sharp");
  sharp.cache(false); // no open file handles, so the temp folder can be removed on Windows
  const minimal = (designs) => ({ designs, categories: [], home: { browse: [] }, guides: {} });
  const errorsFor = async (design) => (await checkAssets(minimal([design]), root)).errors.join("\n");

  it("requires the original, and generated, current, unedited public images", async () => {
    const original = `${dir}/assets/source-images/rangolis/lotus-diya-rangoli.jpg`;
    assert.match(await errorsFor(colourRangoli()), /source not found: assets\/source-images\/rangolis\/lotus-diya-rangoli.jpg/);

    mkdirSync(`${dir}/assets/source-images/rangolis`, { recursive: true });
    mkdirSync(`${dir}/public/og/designs`, { recursive: true });
    await sharp({ create: { width: 400, height: 400, channels: 3, background: "#d94f7c" } }).jpeg().toFile(original);
    await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } }).png().toFile(`${dir}/public/og/designs/lotus-diya-rangoli.png`);
    assert.match(await errorsFor(colourRangoli()), /lotus-diya-rangoli.webp has not been generated \(run npm run images:process\)/);

    await processImages({ root, designs: [colourRangoli()] });
    assert.equal(await errorsFor(colourRangoli()), "");

    // Declared sizes must match the files.
    assert.match(await errorsFor(colourRangoli({ artwork: { ...colourRangoli().artwork, height: 300 } })), /shape differs/);
    assert.match(await errorsFor(colourRangoli({ artwork: { ...colourRangoli().artwork, width: 800, height: 800 } })), /file is only 400×400/);

    // Settings changed: the artist grants permission, so the images now need the watermark.
    assert.match(await errorsFor(colourRangoli({ credit: { ...colourRangoli().credit, watermark: true } })), /out of date/);

    // A public image edited by hand is refused.
    await sharp({ create: { width: 400, height: 400, channels: 3, background: "#000000" } }).webp().toFile(`${dir}/public/images/rangolis/lotus-diya-rangoli.webp`);
    assert.match(await errorsFor(colourRangoli()), /was changed after it was generated; only generated images may be published/);
  });

  it("warns about files the pipeline didn't make and originals no design uses", async () => {
    writeFileSync(`${dir}/public/images/rangolis/stray.png`, "x");
    writeFileSync(`${dir}/assets/source-images/rangolis/unused.jpg`, "x");
    const { warnings } = await checkAssets(minimal([colourRangoli()]), root);
    assert.match(warnings.join(), /stray.png was not made by the image pipeline/);
    assert.match(warnings.join(), /unused.jpg is not used by any design/);
  });
});

describe("duplicate artwork", () => {
  const dir = mkdtempSync(join(tmpdir(), "rangoli-dupes-"));
  const root = `${dir}/`;
  after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const sharp = createRequire(new URL("../package.json", import.meta.url))("sharp");
  sharp.cache(false);
  const minimal = (designs) => ({ designs, categories: [], home: { browse: [] }, guides: {} });
  const rangoli = (slug, extension) =>
    colourRangoli({
      slug,
      title: slug,
      source: { file: `rangolis/${slug}.${extension}` },
      artwork: { src: `/images/rangolis/${slug}.webp`, width: 600, height: 600, alt: "A test pattern of rings" },
      thumbnail: { src: `/images/thumbnails/${slug}.webp`, width: 600, height: 600 },
      download: { src: `/images/rangolis/${slug}-print.${extension === "png" ? "png" : "jpg"}`, width: 600, height: 600 },
    });
  const rings = (count, colour) =>
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#2b2420"/>${Array.from({ length: count }, (_, i) => `<circle cx="300" cy="300" r="${40 + i * 50}" fill="none" stroke="${colour}" stroke-width="14"/>`).join("")}</svg>`);

  it("flags the same original twice, and a resized, recoloured copy under a new name, but not a different pattern", async () => {
    const folder = `${dir}/assets/source-images/rangolis`;
    mkdirSync(folder, { recursive: true });
    await sharp(rings(5, "#f2a516")).jpeg({ quality: 92 }).toFile(`${folder}/rings.jpg`);
    await sharp(rings(5, "#f5c518")).resize(500).png().toFile(`${folder}/rings-again.png`); // re-drawn in a slightly different yellow, smaller
    writeFileSync(`${folder}/rings-copy.jpg`, readFileSync(`${folder}/rings.jpg`));
    await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#2b2420"/><path d="M300 40L560 300L300 560L40 300Z" fill="none" stroke="#f2a516" stroke-width="14"/><path d="M40 40L560 560M560 40L40 560" stroke="#c8102e" stroke-width="10"/></svg>`)).jpeg().toFile(`${folder}/diamond.jpg`);
    const designs = [rangoli("rings", "jpg"), rangoli("rings-again", "png"), rangoli("rings-copy", "jpg"), rangoli("diamond", "jpg")];
    designs[1].artwork = { ...designs[1].artwork, width: 500, height: 500 };
    designs[1].thumbnail = { ...designs[1].thumbnail, width: 500, height: 500 };
    designs[1].download = { ...designs[1].download, width: 500, height: 500 };
    await processImages({ root, designs });
    const errors = (await checkAssets(minimal(designs), root)).errors.join("\n");
    assert.match(errors, /designs\["rings-copy"\]: its original is the same file as designs\["rings"\]/);
    assert.match(errors, /designs\["rings-again"\] looks like the same picture as designs\["rings"\]/);
    assert.doesNotMatch(errors, /"diamond"\] looks like|picture as designs\["diamond"/);
    assert.doesNotMatch(errors, /"rings-copy"\] looks like/, "an exact copy is reported once");
  });

  it("keeps unverified artwork out of the site", async () => {
    mkdirSync(`${dir}/assets/unverified`, { recursive: true });
    mkdirSync(`${dir}/data`, { recursive: true });
    writeFileSync(`${dir}/assets/unverified/found.jpg`, readFileSync(`${dir}/assets/source-images/rangolis/diamond.jpg`));
    const designs = [rangoli("diamond", "jpg")];
    const check = async (entries) => {
      writeFileSync(`${dir}/data/unverified.json`, JSON.stringify(entries));
      return (await checkAssets(minimal(designs), root)).errors.join("\n");
    };
    assert.match(await check([{ file: "found.jpg", foundAt: "a website", status: "unverified" }]), /found.jpg is published as a design; confirm its rights/);
    assert.match(await check([{ file: "missing.jpg", foundAt: "a website", status: "unverified" }]), /assets\/unverified\/missing.jpg not found/);
    assert.match(await check([{ file: "found.jpg", status: "verified" }]), /status must be "unverified"[\s\S]*foundAt/);
  });

  it("keeps copies of a real design above the threshold", async () => {
    const { fingerprint, similarity, DUPLICATE_CORRELATION } = await import("../scripts/images/fingerprint.mjs");
    for (const design of real.designs.filter((_, index) => index % 10 === 0)) {
      const file = fileURLToPath(new URL(`../public${design.artwork.src}`, import.meta.url));
      const copy = await sharp(file).resize(300).jpeg({ quality: 50 }).toBuffer();
      const score = similarity(await fingerprint(sharp, file), await fingerprint(sharp, copy));
      assert.ok(score >= DUPLICATE_CORRELATION, `${design.slug}: ${score}`);
    }
  });
});

describe("artwork helpers", () => {
  it("offer the right download and card image for each kind of design", () => {
    const kolam = real.designs[0];
    assert.deepEqual(downloadFor(kolam), {
      src: `/images/kolams/${kolam.slug}-print.png`,
      filename: `${kolam.slug}.png`,
      label: "Download PNG",
      note: "2400 × 2400 px PNG. Free to download for personal use and practice.",
    });
    const photo = colourRangoli();
    assert.equal(downloadFor(photo).filename, "lotus-diya-rangoli.jpg");
    assert.equal(downloadFor(photo).label, "Download JPEG");
    assert.equal(cardImage(photo).src, "/images/thumbnails/lotus-diya-rangoli.webp");
    assert.equal(cardImage(photo).alt, photo.artwork.alt);
    const { thumbnail, ...noThumb } = photo;
    assert.ok(thumbnail);
    assert.equal(cardImage(noThumb).src, photo.artwork.src);
    assert.equal(imageFormat("/a/b.AVIF").mime, "image/avif");
    assert.equal(imageFormat("/a/b.gif"), null);
  });
});

describe("30 Days of Margazhi", () => {
  const data = structuredClone(real);
  const series = data.collections.find((item) => item.slug === "30-days-of-margazhi-kolam");
  const bySlug = new Map(data.designs.map((design) => [design.slug, design]));

  it("has 30 distinct days, each a published kolam with artwork and a guide", () => {
    assert.equal(series.designs.length, 30);
    assert.equal(new Set(series.designs).size, 30);
    for (const slug of series.designs) {
      const design = bySlug.get(slug);
      assert.ok(design, slug);
      assert.ok(["pulli-kolam", "sikku-kolam"].includes(design.category), `${slug} is a kolam`);
      assert.ok(design.artwork?.src && design.thumbnail?.src, `${slug} has artwork`);
      assert.ok(data.guides[slug], `${slug} has a step-by-step guide`);
    }
  });

  it("keeps style and collection membership separate", () => {
    // Joining the series changes no design's category, occasions or tags.
    for (const slug of series.designs) assert.ok(!("collectionSlug" in bySlug.get(slug)));
  });

  it("gets harder through the month", () => {
    const rank = { beginner: 0, intermediate: 1, advanced: 2 };
    const firstWeek = series.designs.slice(0, 5).map((slug) => rank[bySlug.get(slug).difficulty]);
    const lastWeek = series.designs.slice(25).map((slug) => rank[bySlug.get(slug).difficulty]);
    assert.ok(firstWeek.every((r) => r === 0), "days 1-5 are beginner");
    assert.ok(lastWeek.every((r) => r === 2), "days 26-30 are advanced");
  });
});
