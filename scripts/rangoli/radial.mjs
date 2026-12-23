/**
 * Radial colour rangoli: rings of petals, stars, scallops, dots and bands
 * around a centre, filled with flat powder colours and outlined in white,
 * the way colour rangoli is outlined first and then filled.
 *
 * Each layer records what it depicts, so a design's motifs (floral,
 * geometric, mandala, lamp), colour palette and description come from what
 * is actually drawn.
 */
import { diyaShape } from "./motifs.mjs";

/** Rangoli powder colours, by name. */
export const POWDERS = {
  marigold: { name: "Marigold", hex: "#f2a516" },
  turmeric: { name: "Turmeric yellow", hex: "#f5c518" },
  saffron: { name: "Saffron", hex: "#f26b1d" },
  kumkum: { name: "Kumkum red", hex: "#c8102e" },
  rose: { name: "Rose pink", hex: "#f28cb1" },
  magenta: { name: "Magenta", hex: "#d6246e" },
  violet: { name: "Violet", hex: "#7b3fa0" },
  indigo: { name: "Indigo", hex: "#2e3a87" },
  peacock: { name: "Peacock blue", hex: "#0f7c8c" },
  sky: { name: "Sky blue", hex: "#4fb3e8" },
  leaf: { name: "Leaf green", hex: "#3a9d23" },
  parrot: { name: "Parrot green", hex: "#8cc63f" },
  white: { name: "Rice white", hex: "#fbf8f2" },
  maroon: { name: "Maroon", hex: "#7a1f2b" },
};
export const OUTLINE = "#fbf8f2";

const f = (n) => n.toFixed(2);
const polar = (r, angle) => [r * Math.cos(angle), r * Math.sin(angle)];
const pt = ([x, y]) => `${f(x)} ${f(y)}`;
const TAU = Math.PI * 2;
const angleAt = (i, n, offset = 0) => -Math.PI / 2 + ((i + offset) / n) * TAU;

/** One petal pointing outward along `angle`, from radius r0 to r1, half-width w (radians at mid). */
function petalPath(shape, r0, r1, w, angle) {
  const mid = (r0 + r1) / 2;
  const a = polar(r0, angle);
  const b = polar(r1, angle);
  const side = (sign, r, spread) => polar(r, angle + sign * spread);
  if (shape === "round") {
    const l = side(-1, r1 * 0.98, w * 0.9);
    const rr = side(1, r1 * 0.98, w * 0.9);
    return `M${pt(a)}C${pt(side(-1, mid, w * 1.2))} ${pt(l)} ${pt(b)}C${pt(rr)} ${pt(side(1, mid, w * 1.2))} ${pt(a)}Z`;
  }
  if (shape === "tear") {
    return `M${pt(a)}C${pt(side(-1, mid * 1.05, w * 1.3))} ${pt(side(-1, r1 * 0.95, w * 0.5))} ${pt(b)}C${pt(side(1, r1 * 0.95, w * 0.5))} ${pt(side(1, mid * 1.05, w * 1.3))} ${pt(a)}Z`;
  }
  if (shape === "lotus") {
    // Wide base, curving in to a sharp, slightly flared tip.
    return `M${pt(side(-1, r0, w * 0.7))}C${pt(side(-1, mid, w * 1.25))} ${pt(side(-1, r1 * 0.9, w * 0.2))} ${pt(b)}C${pt(side(1, r1 * 0.9, w * 0.2))} ${pt(side(1, mid, w * 1.25))} ${pt(side(1, r0, w * 0.7))}Z`;
  }
  // almond
  return `M${pt(a)}Q${pt(side(-1, mid, w * 1.6))} ${pt(b)}Q${pt(side(1, mid, w * 1.6))} ${pt(a)}Z`;
}

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
/** Numbers in prose: words up to twenty, numerals above (thirty-two reads worse than 32). */
export const say = (n) => NUMBER_WORDS[n] ?? String(n);

/**
 * Layer builders. Each returns { svg, motif, phrase, colours } where colours
 * are POWDERS keys used. `c` is a colour key (or list for alternating fills).
 */
export const LAYERS = {
  disc: ({ r, c }) => ({ svg: `<circle r="${f(r)}" fill="${POWDERS[c].hex}"/>`, motif: null, phrase: null, colours: [c] }),
  ring: ({ r0, r1, c }) => ({
    svg: `<path fill-rule="evenodd" fill="${POWDERS[c].hex}" d="M${f(r1)} 0A${f(r1)} ${f(r1)} 0 1 0 ${f(-r1)} 0A${f(r1)} ${f(r1)} 0 1 0 ${f(r1)} 0ZM${f(r0)} 0A${f(r0)} ${f(r0)} 0 1 1 ${f(-r0)} 0A${f(r0)} ${f(r0)} 0 1 1 ${f(r0)} 0Z"/>`,
    motif: "geometric",
    phrase: "a coloured band",
    colours: [c],
  }),
  petals: ({ n, r0, r1, shape = "almond", width, c, offset = 0 }) => {
    const fills = [c].flat();
    const w = width ?? (Math.PI / n) * 0.8;
    const paths = Array.from({ length: n }, (_, i) => `<path fill="${POWDERS[fills[i % fills.length]].hex}" d="${petalPath(shape, r0, r1, w, angleAt(i, n, offset))}"/>`);
    const names = { almond: "almond-shaped petals", tear: "teardrop petals", lotus: "lotus petals", round: "rounded petals" };
    return { svg: paths.join(""), motif: "floral", phrase: `a ring of ${say(n)} ${names[shape]}`, colours: fills };
  },
  star: ({ n, r0, r1, c, offset = 0 }) => {
    const points = [];
    for (let i = 0; i < n * 2; i++) points.push(polar(i % 2 ? r0 : r1, angleAt(i / 2, n, offset)));
    return { svg: `<path fill="${POWDERS[c].hex}" d="M${points.map(pt).join("L")}Z"/>`, motif: "geometric", phrase: `${/^(eight|eleven|eighteen)$/.test(say(n)) ? "an" : "a"} ${say(n)}-pointed star`, colours: [c] };
  },
  dots: ({ n, r, size, c, offset = 0 }) => ({
    svg: Array.from({ length: n }, (_, i) => { const [x, y] = polar(r, angleAt(i, n, offset)); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(size)}" fill="${POWDERS[c].hex}"/>`; }).join(""),
    motif: null,
    phrase: `a ring of ${say(n)} dots`,
    colours: [c],
  }),
  scallops: ({ n, r, size, c, offset = 0 }) => {
    const fills = [c].flat();
    return {
      svg: Array.from({ length: n }, (_, i) => { const [x, y] = polar(r, angleAt(i, n, offset)); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(size)}" fill="${POWDERS[fills[i % fills.length]].hex}"/>`; }).join(""),
      motif: "geometric",
      phrase: "a scalloped edge",
      colours: fills,
    };
  },
  zigzag: ({ n, r0, r1, c, offset = 0 }) => {
    const fills = [c].flat();
    const tri = Array.from({ length: n }, (_, i) => {
      const a = angleAt(i, n, offset);
      const half = Math.PI / n;
      return `<path fill="${POWDERS[fills[i % fills.length]].hex}" d="M${pt(polar(r0, a - half))}L${pt(polar(r1, a))}L${pt(polar(r0, a + half))}Z"/>`;
    });
    return { svg: tri.join(""), motif: "geometric", phrase: "a band of triangles", colours: fills };
  },
  leaves: ({ n, r, size, c, offset = 0 }) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = angleAt(i, n, offset);
      for (const sign of [-1, 1]) {
        const base = polar(r, a);
        const tip = polar(r + size, a + sign * 0.12);
        const ctrl1 = polar(r + size * 0.5, a + sign * 0.18);
        const ctrl2 = polar(r + size * 0.6, a + sign * 0.02);
        out.push(`<path fill="${POWDERS[c].hex}" d="M${pt(base)}Q${pt(ctrl1)} ${pt(tip)}Q${pt(ctrl2)} ${pt(base)}Z"/>`);
      }
    }
    return { svg: out.join(""), motif: "floral", phrase: `${say(n)} pairs of leaves`, colours: [c] };
  },
  diyas: ({ n, r, size, body, flame, offset = 0 }) => ({
    svg: Array.from({ length: n }, (_, i) => {
      const a = angleAt(i, n, offset);
      const [x, y] = polar(r, a);
      return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(((a + Math.PI / 2) * 180) / Math.PI)}) scale(${f(size / 100)})">${diyaShape({ body: POWDERS[body].hex, flame: POWDERS[flame].hex, outline: OUTLINE })}</g>`;
    }).join(""),
    motif: "lamp",
    phrase: `${say(n)} lit lamps`,
    colours: [body, flame],
  }),
};

/**
 * Renders a radial design. spec: { ground, layers: [[type, params]…], outline }.
 * Returns { svg, motifs, colours (POWDERS keys, in order of use), phrases }.
 */
export function renderRadial(spec, { size = 800, title, desc } = {}) {
  const built = spec.layers.map(([type, params]) => {
    if (!LAYERS[type]) throw new Error(`unknown layer ${type}`);
    return LAYERS[type](params);
  });
  const stroke = spec.outlineWidth ?? 3;
  const body = built.map((layer) => layer.svg).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
<title>${xml(title ?? "")}</title>${desc ? `\n<desc>${xml(desc)}</desc>` : ""}
<rect width="${size}" height="${size}" fill="${spec.ground}"/>
<g transform="translate(${size / 2} ${size / 2}) scale(${f(size / 800)})" stroke="${spec.outline ?? OUTLINE}" stroke-width="${stroke}" stroke-linejoin="round">${body}</g>
</svg>
`;
  const colours = [...new Set(built.flatMap((layer) => layer.colours))];
  const kinds = new Set(built.map((layer) => layer.motif).filter(Boolean));
  // A mandala: many concentric layers, built up ring by ring.
  if (spec.layers.length >= 7) kinds.add("mandala");
  return { svg, motifs: [...kinds], colours, phrases: built.map((layer) => layer.phrase).filter(Boolean) };
}

/** Same design with colours swapped through a mapping (for an alternate colourway). */
export function recolour(spec, mapping) {
  const swap = (c) => (Array.isArray(c) ? c.map(swap) : mapping[c] ?? c);
  return {
    ...spec,
    ground: mapping.ground ?? spec.ground,
    layers: spec.layers.map(([type, params]) => [type, Object.fromEntries(Object.entries(params).map(([k, v]) => [k, ["c", "body", "flame"].includes(k) ? swap(v) : v]))]),
  };
}

const xml = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");
