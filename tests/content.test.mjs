/**
 * Content validation (lib/validate-data.js + scripts/validate-content.mjs):
 * bad records fail with a clear message, and optional information can be
 * left out without errors. Run with `npm test`.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { cardImage, downloadFor, imageFormat } from "../lib/artwork.js";
import { validateContent } from "../lib/validate-data.js";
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
  artwork: { src: "/artwork/designs/lotus-diya-rangoli.png", width: 400, height: 400, alt: "A pink lotus ringed by yellow petals and four lamps" },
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
    ["missing title", (c) => (c.designs[0].title = ""), /title is required/],
    ["missing description", (c) => delete c.designs[0].description, /description is required/],
    ["unknown category", (c) => (c.designs[0].category = "kolams"), /unknown category "kolams"/],
    ["unknown occasion", (c) => c.designs[0].occasions.push("holi-party"), /unknown occasion/],
    ["unsupported difficulty", (c) => (c.designs[0].difficulty = "easy"), /difficulty must be one of/],
    ["badly written tag", (c) => (c.designs[0].tags = ["Single Line"]), /tag "Single Line"/],
    ["duplicate tag", (c) => (c.designs[0].tags = ["a", "a"]), /duplicate tags/],
    ["misspelt field", (c) => (c.designs[0].ocasions = []), /unknown field "ocasions"/],
    ["unsupported image format", (c) => (c.designs[0].artwork.src = "/artwork/designs/nine-dot-knot.gif"), /unsupported format/],
    ["file not named after the design", (c) => (c.designs[0].artwork.src = "/artwork/designs/image1.svg"), /file names start with the design slug/],
    ["artwork shared by two designs", (c) => (c.designs[1].artwork = { ...c.designs[0].artwork }), /already used by|file names start/],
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
      thumbnail: { src: "/artwork/designs/lotus-diya-rangoli-thumb.webp", width: 200, height: 200 },
      download: { src: "/artwork/designs/lotus-diya-rangoli-print.jpg" },
      colours: [{ name: "Lotus pink", hex: "#d94f7c" }, { name: "Marigold", hex: "#f2a516" }],
      shape: "circular",
      motifs: ["floral", "lamp"],
      regions: ["maharashtra"],
      featured: true,
    });
    assert.equal(errorsAfter((c) => c.designs.push(full)), "");
  });
});

describe("files on disk", () => {
  const dir = mkdtempSync(join(tmpdir(), "rangoli-assets-"));
  const root = `${dir}/`;
  after(() => rmSync(dir, { recursive: true, force: true }));
  const sharp = createRequire(new URL("../package.json", import.meta.url))("sharp");
  const minimal = (designs) => ({ designs, categories: [], home: { browse: [] }, guides: {} });

  it("checks raster artwork exists and matches its declared size", async () => {
    mkdirSync(`${dir}/public/artwork/designs`, { recursive: true });
    mkdirSync(`${dir}/public/og/designs`, { recursive: true });
    const square = { create: { width: 400, height: 400, channels: 3, background: "#d94f7c" } };
    await sharp(square).png().toFile(`${dir}/public/artwork/designs/lotus-diya-rangoli.png`);
    await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } }).png().toFile(`${dir}/public/og/designs/lotus-diya-rangoli.png`);

    assert.deepEqual((await checkAssets(minimal([colourRangoli()]), root)).errors, []);

    const wrongShape = colourRangoli({ artwork: { ...colourRangoli().artwork, width: 400, height: 300 } });
    assert.match((await checkAssets(minimal([wrongShape]), root)).errors.join(), /shape differs/);

    const upscaled = colourRangoli({ artwork: { ...colourRangoli().artwork, width: 800, height: 800 } });
    assert.match((await checkAssets(minimal([upscaled]), root)).errors.join(), /file is only 400×400/);

    const missing = colourRangoli({ thumbnail: { src: "/artwork/designs/lotus-diya-rangoli-thumb.webp", width: 200, height: 200 } });
    assert.match((await checkAssets(minimal([missing]), root)).errors.join(), /file not found: public\/artwork\/designs\/lotus-diya-rangoli-thumb.webp/);
  });

  it("warns about artwork no design uses", async () => {
    await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } }).png().toFile(`${dir}/public/artwork/designs/orphan.png`);
    assert.match((await checkAssets(minimal([colourRangoli()]), root)).warnings.join(), /orphan.png is not used/);
  });
});

describe("artwork helpers", () => {
  it("offer the right download and card image for each kind of design", () => {
    assert.deepEqual(downloadFor(real.designs[0]), {
      src: real.designs[0].artwork.src,
      filename: `${real.designs[0].slug}.svg`,
      label: "Download SVG",
      note: "Free to download. SVG files print sharp at any size.",
    });
    const photo = colourRangoli({ download: { src: "/artwork/designs/lotus-diya-rangoli-print.jpg" } });
    assert.equal(downloadFor(photo).filename, "lotus-diya-rangoli.jpg");
    assert.equal(downloadFor(photo).label, "Download JPEG");
    const withThumb = colourRangoli({ thumbnail: { src: "/artwork/designs/lotus-diya-rangoli-thumb.webp", width: 200, height: 200 } });
    assert.equal(cardImage(withThumb).src, "/artwork/designs/lotus-diya-rangoli-thumb.webp");
    assert.equal(cardImage(withThumb).alt, withThumb.artwork.alt);
    assert.equal(cardImage(colourRangoli()).src, colourRangoli().artwork.src);
    assert.equal(imageFormat("/a/b.AVIF").mime, "image/avif");
    assert.equal(imageFormat("/a/b.gif"), null);
  });
});
