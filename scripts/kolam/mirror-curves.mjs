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

/** Smooth SVG path: quadratic curves between segment midpoints. */
export function curveToPath(points, scale, offset) {
  const p = ([x, y]) => [(x * scale + offset).toFixed(2), (y * scale + offset).toFixed(2)];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = points.length;
  let d = `M${p(mid(points[n - 1], points[0])).join(" ")}`;
  for (let i = 0; i < n; i++) {
    d += `Q${p(points[i]).join(" ")} ${p(mid(points[i], points[(i + 1) % n])).join(" ")}`;
  }
  return `${d}Z`;
}

export function renderSvg(grid, curves, { size = 800, background, ink, title }) {
  const extent = Math.max(grid.width, grid.height) * 2;
  const margin = size * 0.08;
  const scale = (size - margin * 2) / extent;
  const ox = margin + ((extent - grid.width * 2) * scale) / 2;
  const oy = margin + ((extent - grid.height * 2) * scale) / 2;
  const stroke = Math.max(2.5, scale * 0.13);
  const pathFor = (pts) =>
    curveToPath(pts.map(([x, y]) => [x + (ox - margin) / scale, y + (oy - margin) / scale]), scale, margin);
  const dots = grid.dots
    .map(([i, j]) => `<circle cx="${((2 * i + 1) * scale + ox).toFixed(2)}" cy="${((2 * j + 1) * scale + oy).toFixed(2)}" r="${(stroke * 0.9).toFixed(2)}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
<title>${title}</title>
<rect width="${size}" height="${size}" fill="${background}"/>
<g fill="none" stroke="${ink}" stroke-width="${stroke.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${curves.map((c) => `<path d="${pathFor(c)}"/>`).join("")}</g>
<g fill="${ink}">${dots}</g>
</svg>
`;
}
