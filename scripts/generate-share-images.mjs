/**
 * Renders a 1200×630 PNG link preview for every design in data/designs.json
 * into public/og/designs/<slug>.png. Social sites (WhatsApp, Facebook, X)
 * don't show SVG previews, so design pages point og:image at these.
 *
 * Run after adding or changing artwork:  npm run images
 * Uses sharp, which Next.js already installs for image optimisation.
 */
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const OUT = `${ROOT}public/og/designs/`;
const WIDTH = 1200;
const HEIGHT = 630;
const ART = 550;
const PAPER = "#f7f2e8";

const designs = JSON.parse(await readFile(`${ROOT}data/designs.json`, "utf8"));
await mkdir(OUT, { recursive: true });

for (const design of designs) {
  const svg = await readFile(`${ROOT}public${design.artwork.src}`);
  const art = await sharp(svg, { density: 144 }).resize(ART, ART, { fit: "contain", background: PAPER }).png().toBuffer();
  await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: PAPER } })
    .composite([{ input: art, left: (WIDTH - ART) / 2, top: (HEIGHT - ART) / 2 }])
    .png({ compressionLevel: 9 })
    .toFile(`${OUT}${design.slug}.png`);
}
console.log(`public/og/designs: ${designs.length} share images`);
