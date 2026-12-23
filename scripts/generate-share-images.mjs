/**
 * Renders a 1200×630 PNG link preview for every design in data/designs.json
 * into public/og/designs/<slug>.png, and the site-wide card public/og/site.png
 * (used by pages without artwork of their own). Social sites (WhatsApp, Facebook, X)
 * don't show SVG previews, so design pages point og:image at these.
 *
 * Run after adding or changing artwork:  npm run images
 * Artwork is rendered from the clean original in assets/source-images by the
 * image pipeline, so previews carry the watermark under the same rules as
 * the site's images (owned or permitted artwork only).
 * Uses sharp, which Next.js already installs for image optimisation.
 */
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { SITE } from "../constants/site.js";
import { SOURCE_ROOT } from "../lib/artwork.js";
import { renderDerivative } from "./images/pipeline.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const OUT = `${ROOT}public/og/designs/`;
const WIDTH = 1200;
const HEIGHT = 630;
const ART = 550;
const PAPER = "#f7f2e8";
// Flat artwork compresses well to a 256-colour palette: about a third of the
// size with no visible difference.
const PNG_OPTIONS = { palette: true, quality: 90, compressionLevel: 9, effort: 10 };

const designs = JSON.parse(await readFile(`${ROOT}data/designs.json`, "utf8"));
/** The design's artwork at preview size, watermarked if permitted. */
async function preview(design) {
  const source = await readFile(`${ROOT}${SOURCE_ROOT}${design.source.file}`);
  return (await renderDerivative(source, design, "share", { extension: "png" })).buffer;
}
await mkdir(OUT, { recursive: true });

for (const design of designs) {
  const art = await sharp(await preview(design)).resize(ART, ART, { fit: "contain", background: PAPER }).png().toBuffer();
  await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: PAPER } })
    .composite([{ input: art, left: (WIDTH - ART) / 2, top: (HEIGHT - ART) / 2 }])
    .png(PNG_OPTIONS)
    .toFile(`${OUT}${design.slug}.png`);
}
console.log(`public/og/designs: ${designs.length} share images`);

// Site card: three designs on the ivory page, with the name and tagline
// (both from constants/site.js).
const home = JSON.parse(await readFile(`${ROOT}data/home.json`, "utf8"));
const picks = [home.hero.design, ...home.featured].slice(0, 3);
const TILE = 300;
const tiles = await Promise.all(
  picks.map(async (slug) => {
    const design = designs.find((d) => d.slug === slug);
    return sharp(await preview(design)).resize(TILE, TILE, { fit: "contain", background: PAPER }).png().toBuffer();
  }),
);
const xml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const [first, ...rest] = SITE.name.split(" ");
const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <text x="600" y="150" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="76" fill="#2a1f1a">${xml(first)} <tspan fill="#a84a28">${xml(rest.join(" "))}</tspan></text>
  <text x="600" y="205" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="30" fill="#6b5d52" letter-spacing="2">${xml(SITE.tagline)}</text>
</svg>`);
const gap = 36;
const left = (WIDTH - (TILE * 3 + gap * 2)) / 2;
await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: PAPER } })
  .composite([
    { input: text, left: 0, top: 0 },
    ...tiles.map((input, i) => ({ input, left: left + i * (TILE + gap), top: 270 })),
  ])
  .png(PNG_OPTIONS)
  .toFile(`${ROOT}public/og/site.png`);
console.log("public/og/site.png");
