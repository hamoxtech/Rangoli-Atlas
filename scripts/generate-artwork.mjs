/**
 * Regenerates the Dot & Lines generated Sikku Kolam artwork.
 *
 *   node scripts/generate-artwork.mjs
 *
 * Each entry is reproducible from its grid, symmetry, mirror density and
 * seed. The script asserts the expected number of closed lines so a change
 * to the construction code can't silently alter a published design.
 * Metadata (dots, loops) must match data/designs.json.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  createGrid,
  diamondDots,
  placeMirrors,
  renderSvg,
  squareDots,
  traceCurves,
} from "./kolam/mirror-curves.mjs";

const OUT = fileURLToPath(new URL("../public/artwork/", import.meta.url));

// Grounds: washed courtyard floors. Ink: rice flour, or turmeric for festivals.
const GROUND = {
  redOxide: "#8e3b26",
  maroon: "#5a1d24",
  earth: "#2b2420",
  dungWash: "#3b4130",
};
const RICE = "#f6efe2";
const TURMERIC = "#e6b54a";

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
];

await mkdir(`${OUT}designs`, { recursive: true });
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
    title: design.slug.replaceAll("-", " "),
  });
  await writeFile(`${OUT}designs/${design.slug}.svg`, svg);
  console.log(`${design.slug}: ${design.dots.length} dots, ${curves.length} loop(s)`);
}

// Category illustration: the bare dot grid every pulli kolam starts from.
const startGrid = createGrid(diamondDots(3));
await writeFile(
  `${OUT}illustrations/pulli-dot-grid.svg`,
  renderSvg(startGrid, [], { background: GROUND.earth, ink: RICE, title: "A diamond grid of dots" }),
);
console.log("illustrations/pulli-dot-grid.svg");
