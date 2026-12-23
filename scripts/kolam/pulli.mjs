/**
 * Pulli kolam: straight lines that join neighbouring dots.
 *
 * Two dot arrangements:
 * - ner pulli ("straight dots"): a square lattice, cropped to a square or a
 *   diamond. Each dot has eight neighbours (across, down and diagonal).
 * - idukku pulli ("dots in between"): every other row shifted by half a
 *   space, here cropped to a hexagon (rows 3-4-5-4-3 and so on). Each dot
 *   has six neighbours.
 *
 * A design is a list of layers, each a symmetric figure built only from
 * lines between neighbouring dots (so every line can be drawn dot to dot).
 * The same layers drive the artwork, the step-by-step guide and the text.
 */

const SQRT3 = Math.sqrt(3);
const key = ([a, b]) => `${a},${b}`;

/* ---------------- Dot arrangements ---------------- */

/** Square lattice. shape "square" (n × n, n odd) or "diamond" (|x|+|y| ≤ radius). */
export function nerPulli(shape, radius) {
  const dots = [];
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      if (shape === "square" || Math.abs(x) + Math.abs(y) <= radius) dots.push([x, y]);
    }
  }
  const rows = [];
  for (const [, y] of dots) rows[y + radius] = (rows[y + radius] ?? 0) + 1;
  const n = radius * 2 + 1;
  return {
    kind: "ner",
    shape,
    radius,
    dots,
    has: new Set(dots.map(key)),
    position: ([x, y]) => [x, y],
    rows,
    grid: {
      type: shape === "square" ? "square" : "diamond",
      size: n,
      rows: n,
      ...(shape === "square" && { columns: n }),
      dots: dots.length,
      layout: shape === "square" ? `${n} × ${n} square` : `${rows.join("-")} diamond`,
    },
  };
}

/** Staggered (idukku) lattice cropped to a hexagon, in axial coordinates (q, r). */
export function idukkuPulli(radius) {
  const dots = [];
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (Math.abs(q + r) <= radius) dots.push([q, r]);
    }
  }
  const rows = [];
  for (const [, r] of dots) rows[r + radius] = (rows[r + radius] ?? 0) + 1;
  return {
    kind: "idukku",
    shape: "hexagon",
    radius,
    dots,
    has: new Set(dots.map(key)),
    position: ([q, r]) => [q + r / 2, (r * SQRT3) / 2],
    rows,
    grid: {
      type: "staggered",
      size: radius * 2 + 1,
      rows: radius * 2 + 1,
      dots: dots.length,
      layout: `${rows.join("-")} staggered rows`,
    },
  };
}

/* ---------------- Layers ---------------- */

/** Joins consecutive points into edges; closed adds the last-to-first edge. */
function polyline(points, closed = false) {
  const edges = [];
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) edges.push([points[i], points[(i + 1) % points.length]]);
  return edges;
}

/** Splits a straight run from a to b (a whole number of lattice steps) into unit edges. */
function run(a, b) {
  // Runs follow one lattice direction, so the number of unit steps is the gcd of the deltas.
  const gcd = (m, n) => (n ? gcd(n, m % n) : m);
  const steps = gcd(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  const points = [];
  for (let s = 0; s <= steps; s++) points.push([a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps]);
  return polyline(points);
}

const D4 = [
  ([x, y]) => [x, y], ([x, y]) => [-y, x], ([x, y]) => [-x, -y], ([x, y]) => [y, -x],
  ([x, y]) => [-x, y], ([x, y]) => [y, x], ([x, y]) => [x, -y], ([x, y]) => [-y, -x],
];
const rotateHex = ([q, r]) => [-r, q + r];
const D6 = (() => {
  const list = [];
  let f = (p) => p;
  for (let i = 0; i < 6; i++) {
    const g = f;
    list.push(g, (p) => g([p[1], p[0]]));
    f = (p) => rotateHex(g(p));
  }
  return list;
})();

/** Every symmetric copy of some edges (no duplicates). */
function symmetric(edges, group) {
  const seen = new Map();
  for (const t of group) {
    for (const [a, b] of edges) {
      const e = [t(a), t(b)].map((p) => p.map((v) => v + 0));
      const k = [key(e[0]), key(e[1])].sort().join("|");
      if (!seen.has(k)) seen.set(k, e);
    }
  }
  return [...seen.values()];
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six"];
const out = (k) => `${WORDS[k] ?? k} dots out`;

/**
 * Square-lattice figures. Each returns { edges, phrase } where phrase
 * describes the figure for alt text and steps ("a diamond around the centre").
 */
export const NER_LAYERS = {
  /** Square outline k dots from the centre (lines across and down). */
  square: (k) => ({ edges: symmetric(run([-k, -k], [k, -k]), D4), phrase: k === 1 ? "a small square around the centre dot" : `a square frame ${out(k)}` }),
  /** Diamond outline: diagonal lines through the dots k away on each axis. */
  diamond: (k) => ({ edges: symmetric(run([0, -k], [k, 0]), D4), phrase: k === 1 ? "a small diamond around the centre dot" : `a diamond ${out(k)}` }),
  /** Lines along the axes from ring a to ring b: a cross. */
  cross: (a, b) => ({ edges: symmetric(run([0, a], [0, b]), D4), phrase: a === 0 ? "a cross through the centre" : "four arms reaching outwards" }),
  /** Lines along the diagonals from ring a to ring b. */
  rays: (a, b) => ({ edges: symmetric(run([a, a], [b, b]), D4), phrase: a === 0 ? "diagonal rays from the centre" : "four diagonal rays towards the corners" }),
  /** Arrow points on the axes at ring k: two diagonal lines meeting at each tip. */
  tips: (k) => ({ edges: symmetric([[[0, k], [1, k - 1]]], D4), phrase: "pointed tips on the four arms" }),
  /** A small diamond around each corner dot of ring k. */
  cornerDiamonds: (k) => ({ edges: symmetric(polyline([[k, k - 1], [k + 1, k], [k, k + 1], [k - 1, k]], true), D4), phrase: "a small diamond at each corner" }),
  /** A small diamond around the dot k out on each axis. */
  sideDiamonds: (k) => ({ edges: symmetric(polyline([[0, k - 1], [1, k], [0, k + 1], [-1, k]], true), D4), phrase: "a small diamond on each side" }),
  /** A crown: a zigzag between rings k-1 and k all the way round. */
  zigzag: (k) => {
    const points = [];
    for (let x = -k; x <= k; x++) points.push([x, (x + k) % 2 === 0 ? -k : -(k - 1)]);
    return { edges: symmetric(polyline(points), D4), phrase: "a zigzag border" };
  },
  /** Square petals: at each diagonal corner of ring k, a square joined to the next ring. */
  cornerSquares: (k) => ({ edges: symmetric(polyline([[k, k], [k + 1, k], [k + 1, k + 1], [k, k + 1]], true), D4), phrase: "a square in each corner" }),
};

/** Staggered-lattice figures, same shape as NER_LAYERS. */
export const IDUKKU_LAYERS = {
  /** Hexagon outline k steps from the centre. */
  hexagon: (k) => ({ edges: symmetric(run([k, 0], [0, k]), D6), phrase: k === 1 ? "a small hexagon around the centre dot" : `a hexagon ${out(k)}` }),
  /** Six lines from ring a to ring b along the six directions. */
  spokes: (a, b) => ({ edges: symmetric(run([a, 0], [b, 0]), D6), phrase: a === 0 ? "six spokes from the centre" : "six arms reaching outwards" }),
  /** Two interlaced triangles with sides of 3m: a six-pointed star. */
  star: (m) => ({
    edges: symmetric([...run([2 * m, -m], [-m, -m]), ...run([-m, 2 * m], [2 * m, -m]), ...run([-m, -m], [-m, 2 * m])], D6),
    phrase: "a six-pointed star of two interlaced triangles",
  }),
  /** A small hexagon around each dot k out along the six directions: a flower of hexagons. */
  petals: (k) => ({
    edges: symmetric(polyline([[k + 1, 0], [k, 1], [k - 1, 1], [k - 1, 0], [k, -1], [k + 1, -1]], true), D6),
    phrase: "a ring of six small hexagons, like petals",
  }),
  /** A rhombus on each of the six directions, from ring a to ring a+2. */
  rhombi: (a) => ({ edges: symmetric(polyline([[a, 0], [a + 1, 0], [a + 2, -1], [a + 1, -1]], true), D6), phrase: "six diamond-shaped petals" }),
  /** Arrow tips at ring k: two lines meeting at the dot k out on each direction. */
  tips: (k) => ({ edges: symmetric([[[k, 0], [k - 1, 1]], [[k, 0], [k, -1]]], D6), phrase: "pointed tips on the six arms" }),
};

/** Builds a design from layer specs like ["diamond", 2]; checks every line joins neighbouring dots. */
export function buildPulli(lattice, specs) {
  const library = lattice.kind === "ner" ? NER_LAYERS : IDUKKU_LAYERS;
  const neighbour =
    lattice.kind === "ner"
      ? ([a, b], [c, d]) => Math.max(Math.abs(a - c), Math.abs(b - d)) === 1
      : ([a, b], [c, d]) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].some(([dq, dr]) => a + dq === c && b + dr === d);
  const seen = new Set();
  const layers = specs.map(([name, ...args]) => {
    if (!library[name]) throw new Error(`unknown ${lattice.kind} layer "${name}"`);
    const layer = library[name](...args);
    const edges = [];
    for (const edge of layer.edges) {
      for (const point of edge) {
        if (!lattice.has.has(key(point))) throw new Error(`${name}(${args}) reaches beyond the dot grid at ${key(point)}`);
      }
      if (!neighbour(...edge)) throw new Error(`${name}(${args}): ${key(edge[0])}–${key(edge[1])} does not join neighbouring dots`);
      const k = edge.map(key).sort().join("|");
      if (!seen.has(k)) {
        seen.add(k);
        edges.push(edge);
      }
    }
    if (!edges.length) throw new Error(`${name}(${args}) adds no new lines`);
    return { name, args, phrase: layer.phrase, edges };
  });
  const used = new Set(layers.flatMap((layer) => layer.edges.flat().map(key)));
  return { lattice, layers, lines: seen.size, dotsJoined: used.size };
}

/* ---------------- Rendering ---------------- */

function frame(lattice, size) {
  const points = lattice.dots.map(lattice.position);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const margin = size * 0.14;
  const scale = (size - margin * 2) / Math.max(spanX, spanY);
  const ox = size / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * scale;
  const oy = size / 2 - ((Math.max(...ys) + Math.min(...ys)) / 2) * scale;
  return { px: (p) => { const [x, y] = lattice.position(p); return [x * scale + ox, y * scale + oy]; }, scale };
}

const f = (n) => n.toFixed(2);
const xmlText = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const linesPath = (edges, px) => edges.map(([a, b]) => { const p = px(a); const q = px(b); return `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`; }).join("");

/** Finished artwork: lines on a ground, dots on top. `inks`: one colour per layer (cycled). */
export function renderPulli(design, { size = 800, ground, inks, dotInk, title, desc }) {
  const { px, scale } = frame(design.lattice, size);
  const stroke = Math.max(3, scale * 0.085);
  const layers = design.layers
    .map((layer, i) => `<path stroke="${inks[i % inks.length]}" d="${linesPath(layer.edges, px)}"/>`)
    .join("");
  const dots = design.lattice.dots.map((d) => { const [x, y] = px(d); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(stroke * 1.25)}"/>`; }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
<title>${xmlText(title)}</title>${desc ? `\n<desc>${xmlText(desc)}</desc>` : ""}
<rect width="${size}" height="${size}" fill="${ground}"/>
<g fill="none" stroke-width="${f(stroke)}" stroke-linecap="round" stroke-linejoin="round">${layers}</g>
<g fill="${dotInk ?? inks[0]}">${dots}</g>
</svg>
`;
}

export const GUIDE = { paper: "#fbf8f2", dot: "#2a1f1a", done: "#c9bba7", current: "#a84a28" };

/** A guide stage on paper: lines already drawn in grey, the new lines in terracotta. */
export function renderPulliGuide(design, { size = 600, title, done = [], current = [] }) {
  const { px, scale } = frame(design.lattice, size);
  const stroke = Math.max(2.5, scale * 0.07);
  const edgesOf = (indices) => indices.flatMap((i) => design.layers[i].edges);
  const dots = design.lattice.dots.map((d) => { const [x, y] = px(d); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(stroke * 1.2)}"/>`; }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
<title>${xmlText(title)}</title>
<rect width="${size}" height="${size}" fill="${GUIDE.paper}"/>
<g fill="none" stroke-width="${f(stroke)}" stroke-linecap="round"><path stroke="${GUIDE.done}" d="${linesPath(edgesOf(done), px)}"/><path stroke="${GUIDE.current}" d="${linesPath(edgesOf(current), px)}"/></g>
<g fill="${GUIDE.dot}">${dots}</g>
</svg>
`;
}

/** "rows of 3, 4, 5, 4 and 3" / "5 rows of 5". */
export function describeRows(rows) {
  if (rows.every((count) => count === rows[0])) return `${rows.length} rows of ${rows[0]}`;
  return `rows of ${rows.slice(0, -1).join(", ")} and ${rows.at(-1)}`;
}

export const listJoin = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
