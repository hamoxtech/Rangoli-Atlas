/**
 * Explore tests: run with `npm test` (Node's built-in test runner).
 *
 * The filter tests compare lib/explore.js against an independent reference
 * implementation ("oracle") written out explicitly below, for EVERY
 * combination of filter options, on both the real catalogue and a synthetic
 * one that covers every category, grid size, palette, difficulty and
 * occasion kind (including freehand designs with no grid).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DIFFICULTY_LEVELS } from "../constants/designs.js";
import {
  activeFilters,
  emptyState,
  facetCounts,
  findDesigns,
  hasActiveCriteria,
  matchesQuery,
  parseState,
  runExplore,
  serializeState,
  sortRecords,
  toExploreRecord,
  toggleOption,
} from "../lib/explore.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const config = load("explore");
const lookups = {
  categories: load("categories"),
  occasions: load("occasions"),
  families: load("families"),
  difficulties: DIFFICULTY_LEVELS,
};
const designs = load("designs");
const realRecords = designs.map((design) => toExploreRecord(design, lookups));

/* ---------- Synthetic catalogue covering every value ---------- */

const OCCASION_SETS = [[], ["pongal"], ["everyday"], ["wedding", "diwali"], ["margazhi"]];
const syntheticRecords = [];
let n = 0;
for (const category of lookups.categories) {
  for (const size of [null, 3, 4, 5, 7, 9, 11, 13]) {
    for (const palette of ["white", "colour"]) {
      const difficulty = DIFFICULTY_LEVELS[n % 3].id;
      const slug = `fixture-${n}`;
      syntheticRecords.push(
        toExploreRecord(
          {
            slug,
            title: `Fixture ${n}`,
            category: category.slug,
            occasions: OCCASION_SETS[n % OCCASION_SETS.length],
            tags: [],
            difficulty,
            grid: size === null ? null : { type: "square", size, rows: size, columns: size, dots: size * size, layout: `${size} × ${size} square` },
            palette,
            artwork: { src: `/artwork/designs/${slug}.svg`, width: 800, height: 800, alt: slug },
            description: "",
            addedOn: `2026-01-${String((n % 28) + 1).padStart(2, "0")}`,
            featured: n % 7 === 0,
          },
          lookups,
        ),
      );
      n++;
    }
  }
}

/* ---------- Independent reference implementation ---------- */

const FESTIVALS = new Set(lookups.occasions.filter((o) => o.kind === "festival").map((o) => o.slug));
const designBySlug = new Map(
  [...designs, ...syntheticRecords.map((r) => ({ slug: r.slug, occasions: null }))].map((d) => [d.slug, d]),
);

function oracleCategory(record, id) {
  switch (id) {
    case "pulli-kolam": return record.categorySlug === "pulli-kolam";
    case "sikku-kolam": return record.categorySlug === "sikku-kolam";
    case "freehand": return record.categorySlug === "freehand-rangoli";
    case "colour-rangoli": return record.categorySlug === "colour-rangoli";
    case "festival": {
      const occasions = designBySlug.get(record.slug)?.occasions;
      // Synthetic records: derive from their kinds, real ones from the raw occasion list.
      return occasions ? occasions.some((slug) => FESTIVALS.has(slug)) : record.occasionKinds.includes("festival");
    }
    default: throw new Error(id);
  }
}
function oracleDots(record, id) {
  if (record.gridSize === null) return false;
  if (id === "other") return ![3, 5, 7, 9, 11].includes(record.gridSize);
  return record.gridSize === Number(id);
}
function oracle(records, sel) {
  const any = (ids, test) => ids.length === 0 || ids.some(test);
  return records
    .filter(
      (r) =>
        any(sel.category, (id) => oracleCategory(r, id)) &&
        any(sel.difficulty, (id) => r.difficulty === id) &&
        any(sel.dots, (id) => oracleDots(r, id)) &&
        any(sel.palette, (id) => (id === "white" ? r.palette === "white" : r.palette === "colour")),
    )
    .map((r) => r.slug)
    .sort();
}

/** All 2^k subsets of a list, in a stable order. */
function subsets(list) {
  return Array.from({ length: 2 ** list.length }, (_, mask) => list.filter((_, i) => mask & (1 << i)));
}

const groupIds = (id) => config.filters.find((g) => g.id === id).options.map((o) => o.id);
const ALL_SELECTIONS = [];
for (const category of subsets(groupIds("category")))
  for (const difficulty of subsets(groupIds("difficulty")))
    for (const dots of subsets(groupIds("dots")))
      for (const palette of subsets(groupIds("palette")))
        ALL_SELECTIONS.push({ category, difficulty, dots, palette });

const stateFor = (sel, extra = {}) => ({ ...emptyState(config), filters: { ...sel }, ...extra });
const slugsOf = (records) => records.map((r) => r.slug).sort();

/* ---------- Tests ---------- */

describe("config", () => {
  it("has the filter groups and options the oracle expects", () => {
    assert.deepEqual(config.filters.map((g) => g.id), ["category", "difficulty", "dots", "palette"]);
    assert.deepEqual(groupIds("category"), ["pulli-kolam", "sikku-kolam", "freehand", "colour-rangoli", "festival"]);
    assert.deepEqual(groupIds("difficulty"), ["beginner", "intermediate", "advanced"]);
    assert.deepEqual(groupIds("dots"), ["3", "5", "7", "9", "11", "other"]);
    assert.deepEqual(groupIds("palette"), ["white", "colour"]);
    assert.equal(ALL_SELECTIONS.length, 2 ** 5 * 2 ** 3 * 2 ** 6 * 2 ** 2);
  });
});

describe("every filter combination", () => {
  for (const [name, records] of [["real catalogue", realRecords], ["synthetic catalogue", syntheticRecords]]) {
    it(`matches the reference implementation on the ${name} (${ALL_SELECTIONS.length} combinations)`, () => {
      const unlimited = { ...config, pageSize: 10_000 };
      for (const sel of ALL_SELECTIONS) {
        const result = findDesigns(records, stateFor(sel), unlimited);
        const expected = oracle(records, sel);
        assert.equal(result.total, expected.length, JSON.stringify(sel));
        assert.deepEqual(slugsOf(result.visible), expected, JSON.stringify(sel));
      }
    });
  }

  it("facet counts equal the result count after ticking that option (synthetic, every combination)", () => {
    for (const sel of ALL_SELECTIONS) {
      const state = stateFor(sel);
      const facets = facetCounts(syntheticRecords, state, config);
      for (const group of config.filters) {
        for (const option of group.options) {
          // Counting an option = only that option selected in its group, others unchanged.
          const expected = oracle(syntheticRecords, { ...sel, [group.id]: [option.id] }).length;
          assert.equal(facets[group.id][option.id], expected, `${JSON.stringify(sel)} → ${group.id}:${option.id}`);
        }
      }
    }
  });

  it("combines search with every filter combination", () => {
    const queries = ["", "pongal", "5", "diamond", "single line", "white", "zzz-no-match"];
    const unlimited = { ...config, pageSize: 10_000 };
    for (const q of queries) {
      const searchable = new Set(realRecords.filter((r) => matchesQuery(r, q)).map((r) => r.slug));
      for (const sel of ALL_SELECTIONS) {
        const result = findDesigns(realRecords, stateFor(sel, { q }), unlimited);
        const expected = oracle(realRecords, sel).filter((slug) => searchable.has(slug));
        assert.deepEqual(slugsOf(result.visible), expected, `${q} ${JSON.stringify(sel)}`);
      }
    }
  });

  it("covers each option with at least one real design, except styles not yet drawn", () => {
    const facets = facetCounts(realRecords, emptyState(config), config);
    const notYetDrawn = ["pulli-kolam", "freehand", "colour-rangoli"];
    for (const group of config.filters) {
      for (const option of group.options) {
        if (group.id === "category" && notYetDrawn.includes(option.id)) continue;
        assert.ok(facets[group.id][option.id] > 0, `${group.id}:${option.id} has no designs`);
      }
    }
  });
});

describe("dot-count filter", () => {
  const sizesFor = (id) =>
    [...new Set(runExplore(syntheticRecords, stateFor({ ...emptyState(config).filters, dots: [id] }), { ...config, pageSize: 999 }).visible.map((r) => r.gridSize))].sort((a, b) => a - b);

  it("matches the widest row exactly", () => {
    for (const size of [3, 5, 7, 9, 11]) assert.deepEqual(sizesFor(String(size)), [size]);
  });
  it('"Other" means a dot grid of an unlisted size, never freehand', () => {
    assert.deepEqual(sizesFor("other"), [4, 13]);
  });
});

describe("search", () => {
  const find = (q) => realRecords.filter((r) => matchesQuery(r, q)).map((r) => r.slug);

  it("finds every design by name, slug, category, tags, description, dot count and occasion", () => {
    for (const design of designs) {
      const record = realRecords.find((r) => r.slug === design.slug);
      const category = lookups.categories.find((c) => c.slug === design.category);
      const probes = [
        design.title,
        design.title.toUpperCase(),
        design.slug,
        category.name,
        ...design.tags,
        design.description.split(" ").slice(0, 3).join(" "),
        ...(design.grid ? [String(design.grid.dots), `${design.grid.dots} dots`, `${design.grid.size}-dot`] : []),
        ...design.occasions.map((slug) => lookups.occasions.find((o) => o.slug === slug).name),
      ];
      for (const probe of probes) assert.ok(matchesQuery(record, probe), `${design.slug} not found by "${probe}"`);
    }
  });

  it("matches numbers whole, so 5 does not find 25-dot designs on 7-dot grids", () => {
    const five = find("5");
    assert.ok(five.includes("twenty-five-dot-single-line")); // 5 across
    assert.ok(!five.includes("diamond-of-twenty-five")); // 25 dots, 7 across
    assert.ok(find("25").includes("diamond-of-twenty-five"));
    assert.deepEqual(find("5-dot").sort(), find("5").sort());
  });

  it("requires every word, ignores case and extra spaces", () => {
    assert.deepEqual(find("  DIAMOND   pongal "), find("diamond pongal"));
    for (const slug of find("diamond pongal")) {
      const r = realRecords.find((x) => x.slug === slug);
      assert.ok(r.searchText.includes("diamond") && r.searchText.includes("pongal"));
    }
    assert.deepEqual(find("zzz-no-match"), []);
  });

  it("finds kolams by the Tamil plural, Kolangal", () => {
    const kolams = designs.filter((d) => lookups.categories.find((c) => c.slug === d.category).family === "kolam");
    assert.ok(kolams.length > 0);
    assert.deepEqual(find("kolangal").sort(), kolams.map((d) => d.slug).sort());
  });
});

describe("sorting", () => {
  const pairs = (list, check) => list.slice(1).forEach((b, i) => assert.ok(check(list[i], b), `${list[i].slug} before ${b.slug}`));

  for (const records of [realRecords, syntheticRecords]) {
    it(`orders correctly (${records.length} designs)`, () => {
      pairs(sortRecords(records, "easiest"), (a, b) => a.difficultyRank <= b.difficultyRank);
      pairs(sortRecords(records, "hardest"), (a, b) => a.difficultyRank >= b.difficultyRank);
      pairs(sortRecords(records, "dots-asc"), (a, b) => (a.dots ?? Infinity) <= (b.dots ?? Infinity));
      pairs(sortRecords(records, "dots-desc"), (a, b) => (a.dots ?? -1) >= (b.dots ?? -1));
      pairs(sortRecords(records, "name"), (a, b) => a.title.localeCompare(b.title, "en", { numeric: true }) <= 0);
      pairs(sortRecords(records, "newest"), (a, b) => a.addedOn >= b.addedOn);
      pairs(sortRecords(records, "recommended"), (a, b) => Number(a.featured) >= Number(b.featured));
    });
  }

  it("never drops or duplicates designs", () => {
    for (const sort of config.sorts) {
      assert.deepEqual(slugsOf(sortRecords(syntheticRecords, sort.id)), slugsOf(syntheticRecords));
    }
  });
});

describe("runExplore", () => {
  it("returns results and facets together", () => {
    const state = stateFor({ ...emptyState(config).filters, difficulty: ["beginner"] });
    const result = runExplore(realRecords, state, config);
    assert.deepEqual(result.facets, facetCounts(realRecords, state, config));
    assert.deepEqual(result.visible, findDesigns(realRecords, state, config).visible);
  });
});

describe("pagination (Load more)", () => {
  it("shows pageSize × page designs and reports whether more remain", () => {
    const small = { ...config, pageSize: 5 };
    const total = syntheticRecords.length;
    for (let page = 1; page <= Math.ceil(total / 5) + 1; page++) {
      const result = runExplore(syntheticRecords, { ...emptyState(config), page }, small);
      assert.equal(result.visible.length, Math.min(total, page * 5));
      assert.equal(result.hasMore, page * 5 < total);
      assert.equal(result.total, total);
    }
  });

  it("is stable: earlier pages are a prefix of later ones", () => {
    const small = { ...config, pageSize: 4 };
    const one = runExplore(syntheticRecords, { ...emptyState(config), sort: "name" }, small).visible;
    const two = runExplore(syntheticRecords, { ...emptyState(config), sort: "name", page: 2 }, small).visible;
    assert.deepEqual(two.slice(0, 4), one);
  });

  it("uses the configured page size for the real catalogue", () => {
    const result = runExplore(realRecords, emptyState(config), config);
    assert.equal(result.visible.length, Math.min(config.pageSize, realRecords.length));
    assert.equal(result.hasMore, realRecords.length > config.pageSize);
  });
});

describe("URL state", () => {
  it("round-trips every filter combination, with sorts, pages and a query", () => {
    ALL_SELECTIONS.forEach((sel, i) => {
      const state = stateFor(sel, {
        sort: config.sorts[i % config.sorts.length].id,
        page: (i % 3) + 1,
        q: i % 5 === 0 ? "diamond 5" : "",
      });
      assert.deepEqual(parseState(new URLSearchParams(serializeState(state, config)), config), state);
    });
  });

  it("drops unknown or malicious values instead of failing", () => {
    const state = parseState(
      new URLSearchParams("category=sikku-kolam,nope,<script>&difficulty=expert&dots=4&palette=white&sort=random&page=-3"),
      config,
    );
    assert.deepEqual(state.filters.category, ["sikku-kolam"]);
    assert.deepEqual(state.filters.difficulty, []);
    assert.deepEqual(state.filters.dots, []);
    assert.deepEqual(state.filters.palette, ["white"]);
    assert.equal(state.sort, "recommended");
    assert.equal(state.page, 1);
  });

  it("keeps the empty state's URL empty", () => {
    assert.equal(serializeState(emptyState(config), config), "");
  });

  it("keeps commas readable and still parses encoded ones", () => {
    const state = parseState(new URLSearchParams("difficulty=beginner%2Cadvanced"), config);
    assert.deepEqual(state.filters.difficulty, ["beginner", "advanced"]);
    assert.equal(serializeState(state, config), "difficulty=beginner,advanced");
    const withComma = { ...emptyState(config), q: "diamond, pongal" };
    assert.deepEqual(parseState(new URLSearchParams(serializeState(withComma, config)), config), withComma);
  });

  it("orders options as configured, whatever the URL order", () => {
    const state = parseState(new URLSearchParams("dots=11,3,other"), config);
    assert.deepEqual(state.filters.dots, ["3", "11", "other"]);
  });
});

describe("state helpers", () => {
  it("toggling an option adds or removes it and resets paging", () => {
    let state = { ...emptyState(config), page: 3 };
    state = toggleOption(state, "dots", "7", config);
    assert.deepEqual(state.filters.dots, ["7"]);
    assert.equal(state.page, 1);
    state = toggleOption(state, "dots", "3", config);
    assert.deepEqual(state.filters.dots, ["3", "7"]);
    state = toggleOption(state, "dots", "7", config);
    assert.deepEqual(state.filters.dots, ["3"]);
  });

  it("lists active filters for chips and detects active criteria", () => {
    const state = stateFor({ ...emptyState(config).filters, category: ["festival"], palette: ["colour"] });
    assert.deepEqual(activeFilters(state, config).map((f) => f.label), ["Festival designs", "Coloured"]);
    assert.ok(hasActiveCriteria(state));
    assert.ok(!hasActiveCriteria(emptyState(config)));
    assert.ok(hasActiveCriteria({ ...emptyState(config), q: "pongal" }));
  });
});
