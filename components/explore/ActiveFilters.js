"use client";

import Icon from "@/components/ui/Icon";

/** Removable chips for the search text and each ticked option, plus Clear all. */
export default function ActiveFilters({ query, filters, onClearQuery, onRemove, onClearAll }) {
  if (!query.trim() && filters.length === 0) return null;

  const chip =
    "inline-flex min-h-9 items-center gap-1.5 border border-ink/20 bg-paper-raised pr-2 pl-3 text-sm font-medium hover:border-ink";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="sr-only">Active filters</h2>
      <ul className="contents">
        {query.trim() && (
          <li>
            <button type="button" onClick={onClearQuery} className={chip} aria-label={`Remove search “${query.trim()}”`}>
              “{query.trim()}”
              <Icon name="close" className="size-4" />
            </button>
          </li>
        )}
        {filters.map((filter) => (
          <li key={`${filter.groupId}-${filter.optionId}`}>
            <button
              type="button"
              onClick={() => onRemove(filter.groupId, filter.optionId)}
              className={chip}
              aria-label={`Remove filter: ${filter.groupLabel} ${filter.label}`}
            >
              {filter.label}
              <Icon name="close" className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onClearAll}
        className="min-h-9 px-2 text-sm font-semibold text-terracotta underline-offset-4 hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}
