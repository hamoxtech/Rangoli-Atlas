/**
 * Regenerates the Rangoli Atlas generated Sikku Kolam artwork, and for each
 * design its dot grid and step-by-step guide (data/guides.json). Guides are
 * derived from the traced line itself, so they describe the real structure.
 *
 *   node scripts/generate-artwork.mjs
 *
 * Each entry is reproducible from its grid, symmetry, mirror density and
 * seed. The script asserts the expected number of closed lines so a change
 * to the construction code can't silently alter a published design.
 * Metadata (dots, loops) must match data/designs.json.
 */
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  createGrid,
  diamondDots,
  dotsAround,
  placeMirrors,
  renderGuideSvg,
  renderSvg,
  squareDots,
  traceCurves,
} from "./kolam/mirror-curves.mjs";

const OUT = fileURLToPath(new URL("../public/artwork/", import.meta.url));
// Clean originals (never served): scripts/process-images.mjs makes the
// watermarked public images from these.
const SOURCES = fileURLToPath(new URL("../assets/source-images/kolams/", import.meta.url));
const GUIDES_JSON = fileURLToPath(new URL("../data/guides.json", import.meta.url));

// Grounds: washed courtyard floors. Ink: rice flour, or turmeric for festivals.
const GROUND = {
  redOxide: "#8e3b26",
  maroon: "#5a1d24",
  earth: "#2b2420",
  dungWash: "#3b4130",
  riceWash: "#efe4cf",
};
const RICE = "#f6efe2";
const TURMERIC = "#e6b54a";
const KUMKUM = "#b8322a";
// Coloured powders for multi-loop designs: rice, turmeric, kumkum, leaf, indigo.
const POWDERS = [RICE, TURMERIC, "#e0603f", "#9cc27a", "#8fa8e8"];

const DESIGNS = [
  { slug: "nine-dot-knot", dots: squareDots(3), symmetry: "c4", density: 0.3, seed: 1, loops: 1, ground: "redOxide" },
  { slug: "thirteen-dot-diamond", dots: diamondDots(2), symmetry: "c4", density: 0.5, seed: 2, loops: 1, ground: "earth" },
  { slug: "woven-twenty", dots: squareDots(5, 4), mirrors: false, loops: 1, ground: "dungWash" },
  { slug: "twenty-five-dot-single-line", dots: squareDots(5), symmetry: "c4", density: 0.3, seed: 2, loops: 1, ground: "maroon" },
  { slug: "diamond-of-twenty-five", dots: diamondDots(3), symmetry: "c4", density: 0.5, seed: 1, loops: 1, ground: "redOxide" },
  { slug: "five-loop-square", dots: squareDots(5), symmetry: "d4", density: 0.3, seed: 2, loops: 5, ground: "earth" },
  { slug: "three-loop-diamond", dots: diamondDots(3), symmetry: "d4", density: 0.3, seed: 2, loops: 3, ground: "maroon", ink: TURMERIC },
  { slug: "forty-one-dot-diamond", dots: diamondDots(4), symmetry: "c4", density: 0.3, seed: 6, loops: 1, ground: "redOxide" },
  { slug: "forty-nine-dot-lattice", dots: squareDots(7), symmetry: "c4", density: 0.3, seed: 2, loops: 1, ground: "dungWash" },
  { slug: "nine-dot-petals", dots: squareDots(3), symmetry: "c4", density: 0.5, seed: 2, loops: 1, ground: "riceWash", ink: KUMKUM },
  { slug: "thirteen-dot-three-loops", dots: diamondDots(2), symmetry: "d4", density: 0.3, seed: 2, loops: 3, ground: "maroon", ink: [TURMERIC, RICE, RICE] },
  { slug: "sixteen-dot-twin-loops", dots: squareDots(4), symmetry: "c4", density: 0.5, seed: 3, loops: 2, ground: "redOxide" },
  { slug: "five-colour-square", dots: squareDots(5), symmetry: "d4", density: 0.3, seed: 1, loops: 5, ground: "earth", ink: POWDERS },
  { slug: "thirty-six-dot-twin-loops", dots: squareDots(6), symmetry: "c4", density: 0.3, seed: 3, loops: 2, ground: "earth" },
  { slug: "sixty-one-dot-diamond", dots: diamondDots(5), symmetry: "c4", density: 0.3, seed: 5, loops: 1, ground: "maroon" },
];

/** "rows of 1, 3, 5, 3 and 1" / "3 rows of 3" from the dot positions. */
function describeRows(dots) {
  const rows = [];
  for (const [, j] of dots) rows[j] = (rows[j] ?? 0) + 1;
  const counts = rows.filter(Boolean);
  if (counts.every((c) => c === counts[0])) return `${counts.length} rows of ${counts[0]}`;
  return `rows of ${counts.slice(0, -1).join(", ")} and ${counts.at(-1)}`;
}

/**
 * The dot grid (with how to set it out), then the line drawn in stages: in
 * quarters for a single line, or loop by loop when there are several.
 */
function buildGuide(design, curves) {
  const base = `/artwork/guides/${design.slug}`;
  const total = design.dots.length;
  const stages = [];
  const steps = [];
  if (curves.length === 1) {
    const n = curves[0].length;
    const cut = (k) => Math.round((n * k) / 4);
    const texts = [
      ["Start the line", "Begin at the circled point and follow the arrow. Keep the line midway between neighbouring dots, never touching them.", "the first quarter of the line, starting from the circled point"],
      ["Keep weaving", "Curve around each dot you pass, and wherever the line meets itself, cross straight over.", "the second quarter of the line in red, with the part already drawn in grey"],
      ["Keep the rhythm", "Three quarters done. Check each crossing: the lines should pass straight through, like threads in a weave.", "the third quarter of the line in red, with the part already drawn in grey"],
      ["Close the line", `The line returns to where it started. All ${total} dots are now enclosed by one unbroken line.`, "the last quarter of the line in red, joining back to the start"],
    ];
    texts.forEach(([title, body, alt], k) => {
      steps.push({
        title,
        body,
        alt: `Step ${k + 1}: ${alt}`,
        stage: { done: k ? [[0, 0, cut(k)]] : [], current: [[0, cut(k), cut(k + 1)]], marker: k === 0 ? [0, 0] : null },
      });
    });
  } else {
    const past = (n) => (n === 1 ? "circles a single dot" : n === total ? `winds past all ${total} dots` : `winds past ${n} of the ${total} dots`);
    // Two lines cross where both run straight through the same point. At a
    // shared point where a line turns back (a mirror) they only touch.
    const straightThrough = curves.map((points) => {
      const n = points.length;
      const keys = new Set();
      points.forEach((p, i) => {
        const prev = points[(i - 1 + n) % n];
        const next = points[(i + 1) % n];
        if (p[0] - prev[0] === next[0] - p[0] && p[1] - prev[1] === next[1] - p[1]) keys.add(p.join(","));
      });
      return keys;
    });
    const crossesEarlier = (c) =>
      straightThrough.slice(0, c).some((earlier) => [...straightThrough[c]].some((k) => earlier.has(k)));
    curves.forEach((points, c) => {
      const around = dotsAround(points);
      const last = c === curves.length - 1;
      steps.push({
        title: `Draw loop ${c + 1} of ${curves.length}`,
        body:
          (c === 0
            ? `Start at the circled point and follow the arrow until the line returns to where it began. This loop ${past(around)}.`
            : `Start a new line at the circled point. It ${past(around)}${
                crossesEarlier(c) ? ", crossing earlier lines straight over where they meet" : " without touching the earlier lines"
              }.`) +
          (last ? ` All ${total} dots are now enclosed.` : ""),
        alt: `Step ${c + 1}: loop ${c + 1} of ${curves.length} drawn in red${c ? ", earlier loops in grey" : ""}`,
        stage: { done: curves.slice(0, c).map((p, i) => [i, 0, p.length]), current: [[c, 0, points.length]], marker: [c, 0] },
      });
    });
  }
  for (const [index, step] of steps.entries()) stages.push({ file: `step-${index + 1}.svg`, step });
  return {
    files: stages,
    json: {
      source: "generated",
      dotGrid: {
        src: `${base}/grid.svg`,
        width: 600,
        height: 600,
        alt: `Dot grid of ${total} dots in ${describeRows(design.dots)}, with no lines drawn`,
        caption: `Mark ${total} dots in ${describeRows(design.dots)}. Keep the spacing even: every curve depends on it.`,
      },
      steps: stages.map(({ file, step }) => ({
        title: step.title,
        body: step.body,
        image: { src: `${base}/${file}`, width: 600, height: 600, alt: step.alt },
      })),
    },
  };
}

const RECORDS = JSON.parse(await readFile(fileURLToPath(new URL("../data/designs.json", import.meta.url)), "utf8"));
const record = (slug) => {
  const found = RECORDS.find((item) => item.slug === slug);
  if (!found) throw new Error(`${slug}: add it to data/designs.json first`);
  return found;
};

await mkdir(SOURCES, { recursive: true });
const guides = {};
await mkdir(`${OUT}illustrations`, { recursive: true });

for (const design of DESIGNS) {
  const grid = createGrid(design.dots);
  const mirrors = design.mirrors === false ? new Map() : placeMirrors(grid, design);
  const curves = traceCurves(grid, mirrors);
  if (curves.length !== design.loops) {
    throw new Error(`${design.slug}: expected ${design.loops} loops, got ${curves.length}`);
  }
  const svg = renderSvg(grid, curves, {
    background: GROUND[design.ground],
    ink: design.ink ?? RICE,
    // Title and description come from data/designs.json, so the file
    // carries the same name and alt text as the page (useful when the SVG is
    // opened or shared on its own).
    title: `${record(design.slug).title}, a Sikku Kolam by Rangoli Atlas`,
    desc: record(design.slug).artwork.alt,
  });
  await writeFile(`${SOURCES}${design.slug}.svg`, svg);

  const guide = buildGuide(design, curves);
  const dir = `${OUT}guides/${design.slug}/`;
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}grid.svg`, renderGuideSvg(grid, curves, { title: guide.json.dotGrid.alt }));
  for (const { file, step } of guide.files) {
    await writeFile(`${dir}${file}`, renderGuideSvg(grid, curves, { title: step.alt, ...step.stage }));
  }
  guides[design.slug] = guide.json;
  console.log(`${design.slug}: ${design.dots.length} dots, ${curves.length} loop(s)`);
}

// Merge: other scripts (generate-library.mjs) own the rest of the guides.
const allGuides = { ...JSON.parse(await readFile(GUIDES_JSON, "utf8")), ...guides };
await writeFile(GUIDES_JSON, `${JSON.stringify(allGuides, null, 2)}\n`);
console.log(`data/guides.json: ${Object.keys(guides).length} guides`);

// Category illustration: the bare dot grid every pulli kolam starts from.
const startGrid = createGrid(diamondDots(3));
await writeFile(
  `${OUT}illustrations/pulli-dot-grid.svg`,
  renderSvg(startGrid, [], { background: GROUND.earth, ink: RICE, title: "A diamond grid of dots" }),
);
console.log("illustrations/pulli-dot-grid.svg");
