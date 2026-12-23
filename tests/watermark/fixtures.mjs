/**
 * Test images for the watermark pipeline, generated (deterministically) into
 * a temporary project root: the kinds of artwork the site will hold.
 *
 * Each fixture: { design, expect } where design is a minimal design record.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const sharp = createRequire(new URL("../../package.json", import.meta.url))("sharp");

const OWNED = { author: "Rangoli Atlas", license: "original" };
const record = (slug, file, extra = {}) => ({
  slug,
  title: slug.replace(/-/g, " "),
  source: { file },
  artwork: { alt: `Test artwork: ${slug}` },
  credit: OWNED,
  addedOn: "2026-12-23",
  ...extra,
});

/** A simple loop-and-dot kolam centred in w×h, leaving a margin. */
function kolamSvg(w, h, { ink, ground = null, stroke }) {
  const size = Math.min(w, h) * 0.7;
  const x0 = (w - size) / 2;
  const y0 = (h - size) / 2;
  const step = size / 4;
  const dots = [];
  const loops = [];
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const cx = x0 + i * step;
      const cy = y0 + j * step;
      dots.push(`<circle cx="${cx}" cy="${cy}" r="${stroke * 0.9}" fill="${ink}"/>`);
      if (i < 4 && j < 4) loops.push(`<rect x="${cx + step * 0.15}" y="${cy + step * 0.15}" width="${step * 0.7}" height="${step * 0.7}" rx="${step * 0.35}" transform="rotate(45 ${cx + step / 2} ${cy + step / 2})"/>`);
    }
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${ground ? `<rect width="${w}" height="${h}" fill="${ground}"/>` : ""}<g fill="none" stroke="${ink}" stroke-width="${stroke}">${loops.join("")}</g>${dots.join("")}</svg>`);
}

/** A bright rangoli: concentric petals, filling the frame, with a striped border into the corners. */
function brightSvg(w, h) {
  const colours = ["#e63946", "#f4a261", "#2a9d8f", "#e9c46a", "#7b2cbf", "#06d6a0"];
  const cx = w / 2;
  const cy = h / 2;
  const rings = [];
  for (let ring = 6; ring > 0; ring--) {
    const r = (Math.min(w, h) / 2) * (ring / 6) * 0.95;
    const petals = [];
    for (let k = 0; k < 12; k++) {
      petals.push(`<ellipse cx="${cx}" cy="${cy - r * 0.6}" rx="${r * 0.18}" ry="${r * 0.42}" transform="rotate(${k * 30 + ring * 7} ${cx} ${cy})" fill="${colours[(k + ring) % colours.length]}"/>`);
    }
    rings.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${colours[ring % colours.length]}"/>${petals.join("")}`);
  }
  const stripes = [];
  for (let x = 0; x < w + h; x += 40) {
    stripes.push(`<path d="M${x} 0 L${x - h} ${h}" stroke="${colours[(x / 40) % colours.length]}" stroke-width="20"/>`);
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff3d6"/>${stripes.join("")}<rect x="${w * 0.06}" y="${h * 0.06}" width="${w * 0.88}" height="${h * 0.88}" fill="#3d0c11"/>${rings.join("")}</svg>`);
}

/** A colourful flower on a fully transparent background. */
function flowerSvg(size) {
  const c = size / 2;
  const petals = Array.from({ length: 8 }, (_, k) => `<ellipse cx="${c}" cy="${c - size * 0.22}" rx="${size * 0.08}" ry="${size * 0.2}" fill="${k % 2 ? "#d94f7c" : "#f2a516"}" transform="rotate(${k * 45} ${c} ${c})"/>`);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${petals.join("")}<circle cx="${c}" cy="${c}" r="${size * 0.09}" fill="#3a7d44"/></svg>`);
}

export async function makeFixtures(root) {
  const dir = (folder) => {
    mkdirSync(`${root}assets/source-images/${folder}`, { recursive: true });
    return `${root}assets/source-images/${folder}/`;
  };
  const kolams = dir("kolams");
  const rangolis = dir("rangolis");
  const festivals = dir("festivals");

  // 1. White-only kolam photographed on a stone floor: landscape JPEG, textured mid-grey ground.
  const floor = await sharp({ create: { width: 1800, height: 1200, channels: 3, noise: { type: "gaussian", mean: 118, sigma: 9 } } }).blur(1.2).png().toBuffer();
  await sharp(floor).composite([{ input: kolamSvg(1800, 1200, { ink: "#f8f6f0", stroke: 14 }) }]).jpeg({ quality: 90 }).toFile(`${kolams}white-kolam.jpg`);

  // 2. Dark-background artwork: near-black ground, gold lines, square PNG (smaller than the main size: must not be enlarged).
  await sharp(kolamSvg(1200, 1200, { ink: "#e6b54a", ground: "#15110e", stroke: 10 })).png().toFile(`${kolams}dark-ground.png`);

  // 3. Bright colourful rangoli, portrait JPEG, colour right into the corners.
  await sharp(brightSvg(1000, 1500)).jpeg({ quality: 92 }).toFile(`${rangolis}bright-rangoli.jpg`);

  // 4. Transparent PNG: a flower on nothing.
  await sharp(flowerSvg(1000)).png().toFile(`${rangolis}transparent-flower.png`);

  // 5. Light-ground vector kolam (landscape SVG): needs dark lettering.
  writeFileSync(`${festivals}ivory-kolam.svg`, kolamSvg(1000, 700, { ink: "#5a1d24", ground: "#f7f2e8", stroke: 8 }));

  // 6. Someone else's artwork (CC BY, no recorded permission): published unaltered.
  await sharp(flowerSvg(800)).png().toFile(`${rangolis}third-party-flower.png`);

  // 7. Very tall, narrow border design: the mark must shrink to fit the width.
  await sharp(kolamSvg(500, 1600, { ink: "#ffffff", ground: "#3b4130", stroke: 6 })).png().toFile(`${rangolis}tall-border.png`);

  return [
    { design: record("white-kolam", "kolams/white-kolam.jpg"), expect: { ink: "light", shape: "landscape", download: "jpg" } },
    { design: record("dark-ground", "kolams/dark-ground.png"), expect: { ink: "light", shape: "square", download: "png", mainLong: 1200 } },
    { design: record("bright-rangoli", "rangolis/bright-rangoli.jpg", { source: { file: "rangolis/bright-rangoli.jpg", watermark: { style: "outline" } } }), expect: { shape: "portrait", download: "jpg", busy: true } },
    { design: record("transparent-flower", "rangolis/transparent-flower.png"), expect: { ink: "dark", shape: "square", download: "png", alpha: true } },
    { design: record("ivory-kolam", "festivals/ivory-kolam.svg"), expect: { ink: "dark", shape: "landscape", download: "png", mainLong: 1600 } },
    {
      design: record("third-party-flower", "rangolis/third-party-flower.png", { credit: { author: "Test artist", license: "CC-BY-4.0" } }),
      expect: { watermarked: false, shape: "square", download: "png", alpha: true },
    },
    { design: record("tall-border", "rangolis/tall-border.png"), expect: { ink: "light", shape: "portrait", download: "png" } },
  ];
}
