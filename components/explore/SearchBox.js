"use client";

import { useEffect, useId, useRef } from "react";
import { useSearchSuggestions } from "@/components/search/useSearchSuggestions";
import Icon from "@/components/ui/Icon";

/**
 * Instant search: results update as you type, no submit needed, with
 * suggestions of matching styles, collections, occasions and designs.
 * Focuses itself when the page is opened at #search (the header search icon).
 */
export default function SearchBox({ value, onChange, suggestions }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const { inputProps, list } = useSearchSuggestions({
    value,
    onValueChange: onChange,
    // Results are already on the page: Enter just puts the keyboard away.
    onSubmit: () => inputRef.current?.blur(),
    onClear: () => onChange(""),
  });

  useEffect(() => {
    if (window.location.hash === "#search") inputRef.current?.focus();
  }, []);

  return (
    <div id="search" className="scroll-mt-24">
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor={inputId} className="sr-only">
          Search designs
        </label>
        <div className="relative flex items-center gap-3 border border-ink/20 bg-paper-raised px-4 focus-within:border-terracotta focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-terracotta">
          <Icon name="search" className="size-5 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={value}
            {...inputProps}
            placeholder="Search by name, dots, style or occasion"
            enterKeyHint="search"
            className="h-13 w-full min-w-0 bg-transparent text-base placeholder:text-ink-muted focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center text-ink-muted hover:text-ink"
            >
              <Icon name="close" />
            </button>
          )}
          {list}
        </div>
      </form>
      {!value && suggestions.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-1 text-sm text-ink-muted">
          <span className="mr-1">Try</span>
          {suggestions.map((term, index) => (
            <span key={term}>
              <button
                type="button"
                onClick={() => onChange(term)}
                className="min-h-8 font-semibold text-ink underline decoration-rule underline-offset-4 hover:text-terracotta hover:decoration-terracotta"
              >
                {term}
              </button>
              {index < suggestions.length - 1 && <span aria-hidden="true">,</span>}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
