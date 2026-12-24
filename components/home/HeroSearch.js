"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSearchSuggestions } from "@/components/search/useSearchSuggestions";
import Icon from "@/components/ui/Icon";

/**
 * Homepage search with suggestions. Still a plain GET form to /designs?q=,
 * so it works before JavaScript loads; afterwards Enter navigates in-app.
 */
export default function HeroSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const go = (query) => router.push(query.trim() ? `/designs?q=${encodeURIComponent(query.trim())}` : "/designs");
  const { inputProps, list } = useSearchSuggestions({ value, onValueChange: setValue, onSubmit: go, onClear: () => setValue("") });

  return (
    <form
      action="/designs"
      method="get"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        go(value);
      }}
      className="relative mt-8 flex max-w-lg border border-ink/25 bg-paper-raised focus-within:border-terracotta"
    >
      <label htmlFor="hero-search" className="sr-only">
        Search designs
      </label>
      <input
        id="hero-search"
        type="search"
        name="q"
        value={value}
        {...inputProps}
        placeholder="Try peacock, Pongal or 9 dots"
        className="min-h-12 min-w-0 flex-1 bg-transparent px-4 text-base placeholder:text-ink-muted [&::-webkit-search-cancel-button]:appearance-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-terracotta"
      />
      <button type="submit" className="inline-flex min-h-12 items-center gap-2 px-4 font-semibold text-terracotta hover:text-maroon">
        <Icon name="search" className="size-5" />
        <span className="sr-only sm:not-sr-only">Search</span>
      </button>
      {list}
    </form>
  );
}
