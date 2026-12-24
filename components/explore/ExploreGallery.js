"use client";

import { use, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import DesignGrid from "@/components/designs/DesignGrid";
import ActiveFilters from "@/components/explore/ActiveFilters";
import EmptyResults from "@/components/explore/EmptyResults";
import FilterDialog from "@/components/explore/FilterDialog";
import FilterPanel from "@/components/explore/FilterPanel";
import SearchBox from "@/components/explore/SearchBox";
import EmptyState from "@/components/ui/EmptyState";
import { useExploreState } from "@/hooks/useExploreState";
import {
  activeFilters,
  emptyState,
  facetCounts,
  findDesigns,
  hasActiveCriteria,
  runExplore,
  toggleOption,
} from "@/lib/explore";
import { loadSearchIndex } from "@/lib/search-index";

const plural = (count) => `${count} ${count === 1 ? "design" : "designs"}`;

/**
 * The Explore gallery: search, combinable filters, sorting and "Load more".
 * `config` comes from data/explore.json via the server page; the design
 * records are loaded from the static search index. Until they arrive this
 * suspends, so the server-rendered first page stays on screen.
 *
 * The index can only be fetched in the browser, so the server (and the
 * hydrating client, which must match it) render `fallback`, the static first
 * page; the gallery takes over right after hydration.
 */
const noSubscribe = () => () => {};

export default function ExploreGallery({ config, fallback }) {
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!inBrowser) return fallback;
  return <LoadedGallery config={config} />;
}

function LoadedGallery({ config }) {
  const explore = useExploreState(config);
  const records = use(loadSearchIndex());
  if (!records) {
    return (
      <EmptyState
        title="Designs couldn’t be loaded"
        action={
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-12 border border-ink/25 px-6 font-semibold hover:border-ink"
          >
            Try again
          </button>
        }
      >
        Search and filters need a connection the first time you use them. Check your connection and try again.
      </EmptyState>
    );
  }
  return <Gallery records={records} config={config} {...explore} />;
}

function Gallery({ records, config, state, update, updateQuery }) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { total, visible, hasMore, facets } = useMemo(
    () => runExplore(records, state, config),
    [records, state, config],
  );
  const chips = activeFilters(state, config);
  const canClear = hasActiveCriteria(state);

  // Category options with no designs at all, e.g. styles not yet drawn.
  const catalogueCounts = useMemo(() => facetCounts(records, emptyState(config), config), [records, config]);

  const toggle = (groupId, optionId) => update(toggleOption(state, groupId, optionId, config));
  const clearAll = () => {
    updateQuery("");
    update({ ...emptyState(config), sort: state.sort });
  };
  const clearQuery = () => {
    updateQuery("");
    update({ ...state, q: "", page: 1 });
  };

  /* Empty state: the single changes that would bring designs back. */
  const emptySuggestions = useMemo(() => {
    if (total > 0) return [];
    const options = [];
    if (state.q.trim()) {
      const count = findDesigns(records, { ...state, q: "" }, config).total;
      if (count > 0) options.push({ key: "q", label: `Clear search “${state.q.trim()}”`, count, apply: () => clearQuery() });
    }
    for (const filter of activeFilters(state, config)) {
      const next = toggleOption(state, filter.groupId, filter.optionId, config);
      const count = findDesigns(records, next, config).total;
      if (count > 0) {
        options.push({ key: `${filter.groupId}-${filter.optionId}`, label: `Remove “${filter.label}”`, count, apply: () => update(next) });
      }
    }
    return options;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handlers are recreated each render; results depend only on these
  }, [total, state, records, config]);

  const unpublished = state.filters.category
    .filter((id) => catalogueCounts.category[id] === 0)
    .map((id) => config.filters.find((group) => group.id === "category").options.find((option) => option.id === id).label);

  /* Load more: move focus to the first new design so keyboard and
     screen-reader users continue from where the new results begin. */
  const listRef = useRef(null);
  const focusFrom = useRef(null);
  useEffect(() => {
    if (focusFrom.current === null || visible.length <= focusFrom.current) return;
    listRef.current?.children[focusFrom.current]?.querySelector("a")?.focus();
    focusFrom.current = null;
  }, [visible.length]);

  const loadMore = () => {
    focusFrom.current = visible.length;
    update({ ...state, page: state.page + 1 });
  };

  const panelProps = { config, state, facets, onToggle: toggle };

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
      <aside aria-labelledby="filters-heading" className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-3 pb-6 [scrollbar-color:var(--rule)_transparent] scrollbar-thin">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 id="filters-heading" className="text-2xl">
              Filters
            </h2>
            {canClear && (
              <button type="button" onClick={clearAll} className="text-sm font-semibold text-terracotta hover:underline">
                Clear all
              </button>
            )}
          </div>
          <FilterPanel {...panelProps} />
        </div>
      </aside>

      <div className="min-w-0">
        <SearchBox value={state.q} onChange={updateQuery} suggestions={config.suggestions} />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
          <p className="font-semibold" role="status" aria-live="polite" aria-atomic="true">
            {total === records.length && !canClear ? `${plural(total)}` : `${plural(total)} found`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              aria-haspopup="dialog"
              className="inline-flex min-h-11 items-center gap-2 border border-ink/25 px-4 text-sm font-semibold lg:hidden"
            >
              Filters
              {chips.length > 0 && (
                <span className="min-w-5 rounded-full bg-terracotta px-1.5 text-center text-xs leading-5 text-white">
                  {chips.length}
                  <span className="sr-only"> active</span>
                </span>
              )}
            </button>
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only sm:not-sr-only sm:text-ink-muted">Sort by</span>
              <select
                value={state.sort}
                onChange={(event) => update({ ...state, sort: event.target.value, page: 1 })}
                className="min-h-11 cursor-pointer border border-ink/25 bg-paper-raised px-3 text-sm font-semibold"
              >
                {config.sorts.map((sort) => (
                  <option key={sort.id} value={sort.id}>
                    {sort.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {canClear && (
          <div className="mt-4">
            <ActiveFilters
              query={state.q}
              filters={chips}
              onClearQuery={clearQuery}
              onRemove={toggle}
              onClearAll={clearAll}
            />
          </div>
        )}

        <h2 className="sr-only">Results</h2>
        <div className="mt-6">
          {total > 0 ? (
            <DesignGrid designs={visible} columns={3} eagerCount={3} listRef={listRef} />
          ) : (
            <EmptyResults suggestions={emptySuggestions} unpublished={unpublished} onClearAll={clearAll} />
          )}
        </div>

        {total > 0 && (
          <div className="mt-12 flex flex-col items-center gap-4 border-t border-rule pt-8">
            <p className="text-sm text-ink-muted">
              Showing {visible.length} of {plural(total)}
            </p>
            {hasMore && (
              <button
                type="button"
                onClick={loadMore}
                className="min-h-12 border border-ink/25 px-8 text-[0.95rem] font-semibold hover:border-ink"
              >
                Load {Math.min(config.pageSize, total - visible.length)} more
              </button>
            )}
          </div>
        )}
      </div>

      <FilterDialog
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        total={total}
        onClearAll={clearAll}
        canClear={canClear}
        {...panelProps}
      />
    </div>
  );
}
