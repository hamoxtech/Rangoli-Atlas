/**
 * Explore: search, filtering, facet counts, sorting, pagination and URL
 * state for the design gallery.
 *
 * Pure functions (importing only the pure lib/artwork.js), shared by the
 * Explore page (in the browser), lib/data.js (on the server) and the tests.
 * All filter options and sorts come from data/explore.json via `config`.
 *
 * Semantics: options within one filter group are OR-ed ("Beginner or
 * Advanced"); groups are AND-ed ("…and 5 dots"); the search query must also
 * match. An empty group doesn't filter.
 */

import { cardImage } from "./artwork.js";

const DEFAULT_SORT = "recommended";

/* ---------- Records ---------- */

/**
 * Flattens a design into what the gallery needs to filter, sort, search and
 * render. `lookups` = { categories, occasions, families, difficulties } and,
 * optionally, { motifs, regions, shapes } so their labels are searchable.
 */
const labelsFor = (ids = [], list = []) => ids.map((id) => list.find((item) => item.id === id)?.label ?? id);

export function toExploreRecord(design, lookups) {
  const category = lookups.categories.find((item) => item.slug === design.category);
  const family = lookups.families.find((item) => item.slug === category?.family);
  const occasions = design.occasions
    .map((slug) => lookups.occasions.find((item) => item.slug === slug))
    .filter(Boolean);
  const difficultyRank = lookups.difficulties.findIndex((level) => level.id === design.difficulty);
  const grid = design.grid;

  const text = [
    design.title,
    design.slug,
    design.slug.replaceAll("-", " "),
    design.description,
    category?.name,
    ...(category?.aliases ?? []),
    family?.name,
    ...(family?.aliases ?? []),
    ...(design.tags ?? []),
    ...(design.tags ?? []).map((tag) => tag.replaceAll("-", " ")),
    design.difficulty,
    design.palette === "colour" ? "coloured colour color" : "white only rice flour",
    ...occasions.map((occasion) => occasion.name),
    ...occasions.map((occasion) => occasion.kind),
    grid?.layout,
    grid?.type,
    grid ? `${grid.dots} dots ${grid.size}-dot ${grid.size} dot` : "freehand",
    grid?.rows && grid?.columns ? `${grid.columns}x${grid.rows}` : null,
    // Optional descriptive metadata (mostly for colour rangoli).
    ...labelsFor(design.motifs, lookups.motifs),
    ...labelsFor(design.regions, lookups.regions),
    ...labelsFor(design.shape ? [design.shape] : [], lookups.shapes),
    ...(design.colours ?? []).map((colour) => colour.name),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return {
    slug: design.slug,
    title: design.title,
    categorySlug: design.category,
    categoryName: category?.name ?? design.category,
    difficulty: design.difficulty,
    difficultyRank,
    dots: grid?.dots ?? null,
    gridSize: grid?.size ?? null,
    palette: design.palette,
    occasionKinds: [...new Set(occasions.map((occasion) => occasion.kind))],
    featured: Boolean(design.featured),
    addedOn: design.addedOn,
    // Cards use the optional smaller thumbnail when there is one.
    artwork: cardImage(design),
    // Numbers searched as whole numbers, so "5" doesn't match "25 dots".
    searchNumbers: grid ? [grid.size, grid.dots] : [],
    searchText: text,
  };
}

/* ---------- Search ---------- */

function tokenize(query) {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * Every word must match. Plain numbers ("5", "25") match the grid size or
 * dot count exactly; anything else matches as a substring of the record's
 * text (name, slug, category, tags, description, occasions, layout).
 */
export function matchesQuery(record, query) {
  return tokenize(query).every((token) => {
    // "5", "5-dot", "5dots" → a whole-number match on grid size or dot count.
    const number = token.match(/^(\d+)(?:-?dots?)?$/);
    if (number) return record.searchNumbers.includes(Number(number[1]));
    return record.searchText.includes(token);
  });
}

/* ---------- Filters ---------- */

function sizesListedIn(group) {
  return group.options.map((option) => option.match.gridSize).filter((size) => size !== undefined);
}

function matchesOption(record, option, group) {
  const { match } = option;
  if (match.category !== undefined) return record.categorySlug === match.category;
  if (match.difficulty !== undefined) return record.difficulty === match.difficulty;
  if (match.palette !== undefined) return record.palette === match.palette;
  if (match.gridSize !== undefined) return record.gridSize === match.gridSize;
  if (match.occasionKind !== undefined) return record.occasionKinds.includes(match.occasionKind);
  if (match.gridSizeOther) {
    return record.gridSize !== null && !sizesListedIn(group).includes(record.gridSize);
  }
  throw new Error(`Unknown match rule in option "${option.id}"`);
}

function matchesGroup(record, group, selected) {
  if (!selected || selected.length === 0) return true;
  return group.options.some((option) => selected.includes(option.id) && matchesOption(record, option, group));
}

/** All filter groups (optionally ignoring one, for facet counts) and the query. */
function matchesState(record, state, config, ignoreGroupId = null) {
  if (state.q && !matchesQuery(record, state.q)) return false;
  return config.filters.every(
    (group) => group.id === ignoreGroupId || matchesGroup(record, group, state.filters[group.id]),
  );
}

/**
 * How many designs each option would show if it were ticked, given the
 * query and every *other* group's selection. Lets the UI show counts and
 * steer visitors away from dead ends.
 */
export function facetCounts(records, state, config) {
  const counts = {};
  for (const group of config.filters) {
    const pool = records.filter((record) => matchesState(record, state, config, group.id));
    counts[group.id] = {};
    for (const option of group.options) {
      counts[group.id][option.id] = pool.filter((record) => matchesOption(record, option, group)).length;
    }
  }
  return counts;
}

/* ---------- Sorting ---------- */

// One shared collator: localeCompare with options builds a new one on every
// call, which made sorting the full catalogue the slowest step (measured in
// tests/scale/filter-speed.mjs: ~10x faster at 500+ designs).
const TITLE_ORDER = new Intl.Collator("en", { numeric: true });
const byTitle = (a, b) => TITLE_ORDER.compare(a.title, b.title);
// ISO dates (YYYY-MM-DD) sort correctly as plain strings.
const byNewest = (a, b) => (a.addedOn === b.addedOn ? 0 : a.addedOn < b.addedOn ? 1 : -1);
const byDotsAsc = (a, b) => (a.dots ?? Infinity) - (b.dots ?? Infinity);
const byDifficulty = (a, b) => a.difficultyRank - b.difficultyRank;

const SORTERS = {
  recommended: (a, b) => Number(b.featured) - Number(a.featured) || byDifficulty(a, b) || byDotsAsc(a, b) || byTitle(a, b),
  easiest: (a, b) => byDifficulty(a, b) || byDotsAsc(a, b) || byTitle(a, b),
  hardest: (a, b) => byDifficulty(b, a) || byDotsAsc(b, a) || byTitle(a, b),
  "dots-asc": (a, b) => byDotsAsc(a, b) || byTitle(a, b),
  "dots-desc": (a, b) => (b.dots ?? -1) - (a.dots ?? -1) || byTitle(a, b),
  name: byTitle,
  newest: (a, b) => byNewest(a, b) || byTitle(a, b),
};

export function sortRecords(records, sortId) {
  return [...records].sort(SORTERS[sortId] ?? SORTERS[DEFAULT_SORT]);
}

/* ---------- Running a query ---------- */

/** Matching designs in display order, with "Load more" paging applied. */
export function findDesigns(records, state, config) {
  const matching = records.filter((record) => matchesState(record, state, config));
  const sorted = sortRecords(matching, state.sort);
  const visibleCount = Math.min(sorted.length, state.page * config.pageSize);
  return {
    total: sorted.length,
    visible: sorted.slice(0, visibleCount),
    hasMore: visibleCount < sorted.length,
  };
}

/** Everything the gallery renders: results plus per-option counts. */
export function runExplore(records, state, config) {
  return { ...findDesigns(records, state, config), facets: facetCounts(records, state, config) };
}

/* ---------- State and URL ---------- */

/**
 * Explore URL showing designs like `record` in one filter group, e.g. the
 * "5 dots" or "Other" option for its dot grid. Null if no option fits.
 */
export function exploreHrefFor(record, groupId, config, basePath = "/designs") {
  const group = config.filters.find((g) => g.id === groupId);
  const option = group?.options.find((o) => matchesOption(record, o, group));
  if (!option) return null;
  const state = emptyState(config);
  state.filters[groupId] = [option.id];
  return `${basePath}?${serializeState(state, config)}`;
}

export function emptyState(config) {
  return {
    q: "",
    filters: Object.fromEntries(config.filters.map((group) => [group.id, []])),
    sort: DEFAULT_SORT,
    page: 1,
  };
}

/**
 * Reads ?q=&category=a,b&difficulty=&dots=&palette=&sort=&page= .
 * Unknown values are dropped, so hand-edited or stale URLs never break the page.
 */
export function parseState(params, config) {
  const get = (key) => (typeof params.get === "function" ? params.get(key) : params[key]) ?? "";
  const state = emptyState(config);
  state.q = get("q").slice(0, 100);
  for (const group of config.filters) {
    const valid = new Set(group.options.map((option) => option.id));
    const picked = get(group.id).split(",").filter((id) => valid.has(id));
    // Keep config order so URLs and chips are stable.
    state.filters[group.id] = group.options.map((option) => option.id).filter((id) => picked.includes(id));
  }
  const sort = get("sort");
  if (config.sorts.some((item) => item.id === sort)) state.sort = sort;
  const page = Number.parseInt(get("page"), 10);
  if (Number.isInteger(page) && page > 1 && page <= 50) state.page = page;
  return state;
}

/** The inverse of parseState. Defaults are left out to keep URLs short. */
export function serializeState(state, config) {
  const params = new URLSearchParams();
  if (state.q.trim()) params.set("q", state.q.trim());
  for (const group of config.filters) {
    const ids = group.options.map((option) => option.id).filter((id) => state.filters[group.id]?.includes(id));
    if (ids.length > 0) params.set(group.id, ids.join(","));
  }
  if (state.sort !== DEFAULT_SORT) params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  // Commas are safe in a query string; keeping them readable gives
  // shareable URLs like ?difficulty=beginner,advanced. Option ids never
  // contain commas (validated), and URLSearchParams decodes both forms.
  return params.toString().replaceAll("%2C", ",");
}

/** Ticks or unticks an option. Any change in what matches resets paging. */
export function toggleOption(state, groupId, optionId, config) {
  const group = config.filters.find((item) => item.id === groupId);
  const current = state.filters[groupId] ?? [];
  const next = current.includes(optionId)
    ? current.filter((id) => id !== optionId)
    : group.options.map((option) => option.id).filter((id) => id === optionId || current.includes(id));
  return { ...state, filters: { ...state.filters, [groupId]: next }, page: 1 };
}

/** Active selections as a flat list, for "remove this filter" chips. */
export function activeFilters(state, config) {
  return config.filters.flatMap((group) =>
    group.options
      .filter((option) => state.filters[group.id]?.includes(option.id))
      .map((option) => ({ groupId: group.id, groupLabel: group.label, optionId: option.id, label: option.label })),
  );
}

export function hasActiveCriteria(state) {
  return Boolean(state.q.trim()) || Object.values(state.filters).some((ids) => ids.length > 0);
}
