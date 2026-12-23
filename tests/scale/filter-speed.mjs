/**
 * Times Explore's in-browser search and filtering (lib/explore.js) on
 * synthetic catalogues of increasing size. Runs in Node, so numbers are a
 * lower bound for a phone; Chrome's 4x CPU slowdown roughly matches a
 * mid-range phone, so the report also shows ×4.
 *
 *   node tests/scale/filter-speed.mjs
 */
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { emptyState, runExplore, toExploreRecord, toggleOption } from "../../lib/explore.js";
import { syntheticDesigns } from "./synthetic.mjs";

const load = (name) => JSON.parse(readFileSync(new URL(`../../data/${name}.json`, import.meta.url), "utf8"));
const config = load("explore");
const lookups = {
  categories: load("categories"),
  occasions: load("occasions"),
  families: load("families"),
  difficulties: [{ id: "beginner" }, { id: "intermediate" }, { id: "advanced" }],
};
const real = load("designs");

/** Median of several runs, in ms. */
function time(fn, runs = 15) {
  const samples = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    fn();
    samples.push(performance.now() - start);
  }
  return samples.sort((a, b) => a - b)[Math.floor(runs / 2)];
}

const rows = [];
for (const count of [30, 100, 500, 1000, 5000]) {
  const designs = [...real, ...syntheticDesigns(real, count, lookups.occasions)];
  const records = designs.map((design) => toExploreRecord(design, lookups));
  let state = emptyState(config);
  state = toggleOption(state, "difficulty", "beginner", config);
  state = toggleOption(state, "palette", "colour", config);
  const typed = { ...state, q: "lotus" };
  const all = time(() => runExplore(records, emptyState(config), config));
  const filtered = time(() => runExplore(records, typed, config));
  const payload = Buffer.byteLength(JSON.stringify(records));
  rows.push({
    designs: designs.length,
    "all designs (ms)": all.toFixed(2),
    "search + 2 filters (ms)": filtered.toFixed(2),
    "≈ phone, ×4 (ms)": (Math.max(all, filtered) * 4).toFixed(1),
    "records JSON (KB)": Math.round(payload / 1024),
  });
}
console.table(rows);
