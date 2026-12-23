/**
 * Sikku Kolam construction by "mirror curves" (after Paulus Gerdes' analysis
 * of sikku kolam and Lusona drawings).
 *
 * Coordinates: dot (i, j) sits at point (2i + 1, 2j + 1). Points where one
 * coordinate is odd and the other even lie midway between two neighbouring
 * dot positions. The line travels diagonally between those midpoints, so
 * every segment wraps around exactly one dot and never touches it.
 *
 * At each midpoint the line either crosses straight over, or bounces off a
 * two-sided mirror: "V" reverses horizontal travel, "H" reverses vertical
 * travel. Midpoints next to only one dot are always mirrors (the edge of the
 * design), so the line turns back around the outer dots. Mirrors between two
 * dots are the design choices; different placements give different kolams.
 */

const key = (x, y) => `${x},${y}`;

export function squareDots(n, m = n) {
  const dots = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) dots.push([i, j]);
  return dots;
}

/** Rhombus of dots, e.g. radius 2 gives rows of 1-3-5-3-1 (13 dots). */
export function diamondDots(radius) {
  const dots = [];
  const size = radius * 2 + 1;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      if (Math.abs(i - radius) + Math.abs(j - radius) <= radius) dots.push([i, j]);
    }
  }
  return dots;
}

export function createGrid(dots) {
  const set = new Set(dots.map(([i, j]) => key(2 * i + 1, 2 * j + 1)));
  const width = Math.max(...dots.map(([i]) => i)) + 1;
  const height = Math.max(...dots.map(([, j]) => j)) + 1;
  return { dots, has: (x, y) => set.has(key(x, y)), width, height };
}

/** The two dot positions on either side of a midpoint. */
function neighbours(x, y) {
  return x % 2 === 0
    ? [[x - 1, y], [x + 1, y]] // dots side by side
    : [[x, y - 1], [x, y + 1]]; // dots one above the other
}

/** Midpoints that lie between two dots of the design (free for mirrors). */
export function interiorMidpoints(grid) {
  const points = [];
  for (let y = 0; y <= grid.height * 2; y++) {
    for (let x = 0; x <= grid.width * 2; x++) {
      if ((x + y) % 2 === 0) continue;
      const [a, b] = neighbours(x, y);
      if (grid.has(...a) && grid.has(...b)) points.push([x, y]);
    }
  }
  return points;
}

function mirrorAt(grid, mirrors, x, y) {
  const [a, b] = neighbours(x, y);
  const hasA = grid.has(...a);
  const hasB = grid.has(...b);
  if (hasA && hasB) return mirrors.get(key(x, y)) ?? null;
  if (hasA || hasB) return x % 2 === 0 ? "V" : "H"; // the outer edge
  throw new Error(`Line escaped the grid at ${x},${y}`);
}

/** Traces every closed line. Returns an array of point lists. */
export function traceCurves(grid, mirrors) {
  const visited = new Set();
  const segKey = (x, y, dx, dy) => {
    const a = key(x, y);
    const b = key(x + dx, y + dy);
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  };
  const curves = [];

  for (const [i, j] of grid.dots) {
    const cx = 2 * i + 1;
    const cy = 2 * j + 1;
    // The four segments that wrap this dot.
    const starts = [
      [cx - 1, cy, 1, -1],
      [cx, cy - 1, 1, 1],
      [cx + 1, cy, -1, 1],
      [cx, cy + 1, -1, -1],
    ];
    for (const [x0, y0, dx0, dy0] of starts) {
      if (visited.has(segKey(x0, y0, dx0, dy0))) continue;
      const points = [];
      let [x, y, dx, dy] = [x0, y0, dx0, dy0];
      do {
        visited.add(segKey(x, y, dx, dy));
        x += dx;
        y += dy;
        points.push([x, y]);
        const mirror = mirrorAt(grid, mirrors, x, y);
        if (mirror === "V") dx = -dx;
        if (mirror === "H") dy = -dy;
      } while (!(x === x0 && y === y0 && dx === dx0 && dy === dy0));
      curves.push(points);
    }
  }
  return curves;
}

/** Deterministic PRNG so every design can be regenerated exactly. */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Places mirrors with the chosen symmetry: "d4" (four mirror axes and
 * quarter turns, for square or diamond grids), "c4" (quarter turns only) or
 * "d2" (horizontal and vertical axes, for rectangles).
 */
export function placeMirrors(grid, { seed, density, symmetry }) {
  const rand = random(seed);
  const cx = grid.width;
  const cy = grid.height;
  const transforms = [];
  const flip = (s) => (s === "V" ? "H" : s === "H" ? "V" : s);
  if (symmetry === "d2") {
    for (const fx of [1, -1]) for (const fy of [1, -1]) {
      transforms.push(([x, y], s) => [[cx + fx * (x - cx), cy + fy * (y - cy)], s]);
    }
  } else {
    const reflections = symmetry === "d4" ? [1, -1] : [1];
    for (const f of reflections) for (let r = 0; r < 4; r++) {
      transforms.push(([x, y], s) => {
        let u = f * (x - cx);
        let v = y - cy;
        for (let k = 0; k < r; k++) [u, v] = [-v, u];
        return [[cx + u, cy + v], r % 2 ? flip(s) : s];
      });
    }
  }

  const mirrors = new Map();
  const assigned = new Set();
  for (const point of interiorMidpoints(grid)) {
    if (assigned.has(key(...point))) continue;
    const state = rand() < density ? (rand() < 0.5 ? "V" : "H") : null;
    for (const t of transforms) {
      const [[x, y], s] = t(point, state);
      assigned.add(key(x, y));
      if (s) mirrors.set(key(x, y), s);
    }
  }
  return mirrors;
}

/** Pixel mapping that centres the grid in a square canvas. */
function frame(grid, size) {
  const extent = Math.max(grid.width, grid.height) * 2;
  const margin = size * 0.08;
  const scale = (size - margin * 2) / extent;
  const ox = margin + ((extent - grid.width * 2) * scale) / 2;
  const oy = margin + ((extent - grid.height * 2) * scale) / 2;
  return {
    px: ([x, y]) => [x * scale + ox, y * scale + oy],
    stroke: Math.max(2.5, scale * 0.13),
  };
}

const fmt = (point) => point.map((v) => v.toFixed(2)).join(" ");

/**
 * Smooth SVG path through a traced line: quadratic curves between segment
 * midpoints, with the turning points as control points. `from`/`to` draw
 * only part of the line (used for step-by-step guides).
 */
export function pathData(points, px, from = 0, to = points.length) {
  const n = points.length;
  const mid = (i) => {
    const a = points[(i + n) % n];
    const b = points[(i + 1 + n) % n];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  let d = `M${fmt(px(mid(from - 1)))}`;
  for (let i = from; i < to; i++) d += `Q${fmt(px(points[i]))} ${fmt(px(mid(i)))}`;
  return from === 0 && to === n ? `${d}Z` : d;
}

/** Number of distinct dots a traced line passes around. */
export function dotsAround(points) {
  const seen = new Set();
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    // Of the two corners beside a diagonal segment, the odd-odd one is the dot.
    const corner = p[0] % 2 === 1 ? [p[0], q[1]] : [q[0], p[1]];
    seen.add(corner.join(","));
  });
  return seen.size;
}

function dotsSvg(grid, px, r, fill) {
  return `<g fill="${fill}">${grid.dots
    .map(([i, j]) => {
      const [cx, cy] = px([2 * i + 1, 2 * j + 1]);
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}"/>`;
    })
    .join("")}</g>`;
}

/**
 * Finished artwork. `ink` is one colour, or a list used loop by loop (dots
 * take the first), for designs drawn in several coloured powders.
 */
const xmlText = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function renderSvg(grid, curves, { size = 800, background, ink, title, desc }) {
  const inks = Array.isArray(ink) ? ink : [ink];
  const { px, stroke } = frame(grid, size);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
<title>${xmlText(title)}</title>${desc ? `\n<desc>${xmlText(desc)}</desc>` : ""}
<rect width="${size}" height="${size}" fill="${background}"/>
<g fill="none" stroke-width="${stroke.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${curves.map((c, i) => `<path stroke="${inks[i % inks.length]}" d="${pathData(c, px)}"/>`).join("")}</g>
${dotsSvg(grid, px, stroke * 0.9, inks[0])}
</svg>
`;
}

/** Guide palette: printable ink on paper, the new part of the line in terracotta. */
export const GUIDE = { paper: "#fbf8f2", dot: "#2a1f1a", done: "#c9bba7", current: "#a84a28" };

/**
 * One instruction stage on paper. `done` and `current` are lists of
 * [curveIndex, from, to] ranges; `marker` = [curveIndex, from] draws a start
 * point and an arrow showing which way to go.
 */
export function renderGuideSvg(grid, curves, { size = 600, title, done = [], current = [], marker = null }) {
  const { px, stroke } = frame(grid, size);
  const draw = (ranges, colour) =>
    ranges.map(([c, from, to]) => `<path stroke="${colour}" d="${pathData(curves[c], px, from, to)}"/>`).join("");
  let markerSvg = "";
  if (marker) {
    const [c, from] = marker;
    const points = curves[c];
    const n = points.length;
    const a = points[(from - 1 + n) % n];
    const b = points[from % n];
    const start = px([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    const toward = px(b);
    const len = Math.hypot(toward[0] - start[0], toward[1] - start[1]);
    const [ux, uy] = [(toward[0] - start[0]) / len, (toward[1] - start[1]) / len];
    const tip = [start[0] + ux * len * 0.75, start[1] + uy * len * 0.75];
    const w = stroke * 1.6;
    const back = [tip[0] - ux * w * 1.6, tip[1] - uy * w * 1.6];
    const left = [back[0] - uy * w, back[1] + ux * w];
    const right = [back[0] + uy * w, back[1] - ux * w];
    markerSvg = `<circle cx="${start[0].toFixed(2)}" cy="${start[1].toFixed(2)}" r="${(stroke * 2).toFixed(2)}" fill="none" stroke="${GUIDE.current}" stroke-width="${(stroke * 0.8).toFixed(2)}"/><path fill="${GUIDE.current}" d="M${fmt(tip)}L${fmt(left)}L${fmt(right)}Z"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
<title>${xmlText(title)}</title>
<rect width="${size}" height="${size}" fill="${GUIDE.paper}"/>
<g fill="none" stroke-width="${stroke.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${draw(done, GUIDE.done)}${draw(current, GUIDE.current)}</g>
${dotsSvg(grid, px, stroke * 1.05, GUIDE.dot)}${markerSvg}
</svg>
`;
}
