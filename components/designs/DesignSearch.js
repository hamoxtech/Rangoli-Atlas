"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import DesignGrid from "@/components/designs/DesignGrid";
import Icon from "@/components/ui/Icon";

function matches(record, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => record.text.includes(word));
}

/**
 * Client-side search over the (small, static) catalogue. The query lives in
 * the URL (?q=) so results can be bookmarked and shared.
 */
export default function DesignSearch({ records, suggestions }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const inputId = useId();

  const trimmed = query.trim();
  const results = trimmed ? records.filter((record) => matches(record, trimmed)) : [];

  function update(value) {
    setQuery(value);
    const params = new URLSearchParams();
    if (value.trim()) params.set("q", value.trim());
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div>
      <form role="search" onSubmit={(event) => event.preventDefault()} className="max-w-2xl">
        <label htmlFor={inputId} className="sr-only">
          Search designs
        </label>
        <div className="flex items-center gap-3 border-b-2 border-ink pb-2 focus-within:border-terracotta">
          <Icon name="search" className="size-6 shrink-0 text-ink-muted" />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => update(event.target.value)}
            placeholder="Try “pongal”, “beginner” or “diamond”"
            autoComplete="off"
            autoFocus
            className="w-full min-w-0 bg-transparent py-2 font-display text-2xl placeholder:text-ink-muted/70 focus:outline-none sm:text-3xl [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => update("")}
              aria-label="Clear search"
              className="inline-flex size-11 shrink-0 items-center justify-center text-ink-muted hover:text-ink"
            >
              <Icon name="close" />
            </button>
          )}
        </div>
      </form>

      {!trimmed && (
        <div className="mt-8">
          <p className="eyebrow">Popular searches</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((term) => (
              <li key={term}>
                <button
                  type="button"
                  onClick={() => update(term)}
                  className="inline-flex min-h-11 items-center border border-ink/20 px-4 text-sm font-semibold hover:border-ink"
                >
                  {term}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {trimmed && (
        <div className="mt-10">
          <p className="mb-6 text-ink-muted" role="status" aria-live="polite">
            {results.length === 0
              ? `No designs match “${trimmed}”.`
              : `${results.length} ${results.length === 1 ? "design" : "designs"} for “${trimmed}”`}
          </p>
          {results.length > 0 && <DesignGrid designs={results} />}
        </div>
      )}
    </div>
  );
}
