/**
 * The RANGOLI ATLAS watermark, drawn as vector strokes rather than font text.
 *
 * sharp renders SVG <text> with whatever fonts the machine has, so the same
 * script would give different pixels on another computer or in CI. These
 * glyphs are a light, widely tracked geometric capital (circles, straight
 * strokes), drawn on a 100-unit cap height, so every derivative gets exactly
 * the same mark.
 */

// Each glyph: advance width (units) and stroke paths, on a 0–100 cap height.
const GLYPHS = {
  R: { width: 62, d: "M0 100V0H32C51 0 61 11 61 27S51 54 32 54H0M28 54L62 100" },
  A: { width: 74, d: "M0 100L37 0L74 100M12.6 66H61.4" },
  N: { width: 68, d: "M0 100V0L68 100V0" },
  G: { width: 96, d: "M82.5 15.5A48 48 0 1 0 96 50H54" },
  O: { width: 96, d: "M96 50A48 48 0 1 1 0 50A48 48 0 1 1 96 50Z" },
  L: { width: 52, d: "M0 0V100H52" },
  I: { width: 0, d: "M0 0V100" },
  T: { width: 64, d: "M0 0H64M32 0V100" },
  S: {
    width: 58,
    d: "M55 15C49 5 40 0 29 0C14 0 3 8 3 23C3 39 17 44 29 49C43 54 58 59 58 76C58 91 46 100 29 100C16 100 5 94 0 84",
  },
};
// Word space: well beyond the letter tracking, so the two words read apart.
const SPACE = 150;
/** Extra space between letters, in cap-height units: wide tracking reads as a quiet mark. */
const TRACKING = 40;
/** Stroke weight as a fraction of cap height (light, like the site's serif hairlines). */
export const STROKE_RATIO = 0.085;

/** Lays out the text; returns its paths and size in cap-height units. */
export function layoutWordmark(text) {
  const parts = [];
  let x = 0;
  for (const [index, char] of [...text].entries()) {
    if (char === " ") {
      x += SPACE;
      continue;
    }
    const glyph = GLYPHS[char];
    if (!glyph) throw new Error(`The watermark has no glyph for "${char}"`);
    if (index > 0 && text[index - 1] !== " ") x += TRACKING;
    parts.push({ x, d: glyph.d });
    x += glyph.width;
  }
  return { parts, width: x, height: 100 };
}

const round = (n) => Math.round(n * 100) / 100;

/**
 * An SVG the size of the image, with the watermark drawn at (left, top) at
 * `capHeight` pixels. `ink` and `halo` are hex colours; `opacity` applies
 * to the letters, `haloOpacity` to the soft shadow or outline behind them.
 * style: "text" (letters with a soft shadow), "outline" (a firmer halo for
 * busy artwork) or "plate" (a faint band behind the letters).
 */
export function watermarkSvg({ width, height, text, left, top, capHeight, stroke, ink, halo, opacity, haloOpacity, style }) {
  const layout = layoutWordmark(text);
  const scale = capHeight / layout.height;
  const unitStroke = stroke / scale;
  const paths = layout.parts.map((part) => `<path transform="translate(${part.x} 0)" d="${part.d}"/>`).join("");
  const glyphs = (attrs) =>
    `<g transform="translate(${round(left)} ${round(top)}) scale(${scale})" fill="none" stroke-linecap="round" stroke-linejoin="round" ${attrs}>${paths}</g>`;

  const layers = [];
  if (style === "plate") {
    const padX = capHeight * 0.9;
    const padY = capHeight * 0.6;
    layers.push(
      `<rect x="${round(left - padX)}" y="${round(top - padY)}" width="${round(layout.width * scale + padX * 2)}" height="${round(capHeight + padY * 2)}" fill="${halo}" fill-opacity="${haloOpacity}"/>`,
    );
  } else {
    // A blurred, wider copy of the letters in the opposite colour: keeps them
    // legible where the background varies, without a visible box.
    const blur = round(Math.max(capHeight * (style === "outline" ? 0.08 : 0.12), 0.6));
    const haloStroke = round(unitStroke * (style === "outline" ? 3.2 : 2.6));
    layers.push(
      `<filter id="h" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="${blur}"/></filter>`,
      `<g filter="url(#h)" opacity="${haloOpacity}">${glyphs(`stroke="${halo}" stroke-width="${haloStroke}"`)}</g>`,
    );
  }
  layers.push(`<g opacity="${opacity}">${glyphs(`stroke="${ink}" stroke-width="${round(unitStroke)}"`)}</g>`);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${layers.join("")}</svg>`);
}

/** Width in pixels of the text at a given cap height. */
export function wordmarkWidth(text, capHeight) {
  return (layoutWordmark(text).width * capHeight) / 100;
}
