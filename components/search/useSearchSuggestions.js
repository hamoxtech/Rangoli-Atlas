"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { formatDifficulty } from "@/lib/format";
import { designPath } from "@/lib/routes";
import { loadSuggestionData } from "@/lib/search-index";
import { suggest } from "@/lib/suggest";

/**
 * Suggestions under a search box (ARIA 1.2 combobox with a listbox).
 * The index loads on first focus, so pages that never use search never
 * download it. Arrow keys move through options, Enter opens one (or
 * submits the text), Escape closes the list, then clears the box.
 *
 * Returns props for the <input> and the list element to render right after
 * it, inside a `relative` wrapper.
 */
export function useSearchSuggestions({ value, onValueChange, onSubmit, onClear }) {
  const router = useRouter();
  const listId = useId();
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setActive(-1);
  }

  const result = useMemo(() => suggest(value, data), [value, data]);
  const options = useMemo(() => {
    const list = [
      ...result.topics.map((topic) => ({
        key: topic.id,
        group: "topics",
        href: topic.href,
        label: topic.label,
        meta: `${topic.kind} · ${topic.count} ${topic.count === 1 ? "design" : "designs"}`,
      })),
      ...result.designs.map((record) => ({
        key: `design:${record.slug}`,
        group: "designs",
        href: designPath(record.slug),
        label: record.title,
        meta: `${record.categoryName} · ${formatDifficulty(record.difficulty)}`,
        image: record.artwork,
      })),
    ];
    if (result.query && result.total > 0) {
      list.push({ key: "all", group: "all", label: `See all ${result.total} ${result.total === 1 ? "design" : "designs"} for “${result.query}”` });
    }
    return list;
  }, [result]);

  // Typed something with no match: offer the starting points instead.
  const fallback = useMemo(
    () => (result.query && options.length === 0 && data ? suggest("", data).topics : []),
    [result.query, options.length, data],
  );
  const shown = fallback.length
    ? fallback.map((topic) => ({ key: topic.id, group: "fallback", href: topic.href, label: topic.label, meta: `${topic.kind} · ${topic.count} designs` }))
    : options;
  const expanded = open && data !== null && (shown.length > 0 || Boolean(result.query));
  const optionId = (index) => `${listId}-option-${index}`;

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function choose(option) {
    close();
    if (option.href) router.push(option.href);
    else onSubmit?.(value);
  }

  const inputProps = {
    role: "combobox",
    "aria-autocomplete": "list",
    "aria-expanded": expanded,
    "aria-controls": listId,
    "aria-activedescendant": expanded && active >= 0 ? optionId(active) : undefined,
    autoComplete: "off",
    onFocus: () => {
      setOpen(true);
      if (!data) loadSuggestionData().then((loaded) => loaded && setData(loaded));
    },
    onBlur: close,
    onChange: (event) => {
      onValueChange(event.target.value);
      setOpen(true);
    },
    onKeyDown: (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (!shown.length) return;
        event.preventDefault();
        setOpen(true);
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActive((current) => {
          const next = current + step;
          if (next < -1) return shown.length - 1;
          if (next >= shown.length) return -1;
          return next;
        });
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (expanded && active >= 0) choose(shown[active]);
        else {
          close();
          onSubmit?.(value);
        }
      } else if (event.key === "Escape") {
        if (expanded) {
          event.preventDefault();
          close();
        } else if (value) {
          onClear?.();
        }
      } else if (event.key === "Tab") {
        close();
      }
    },
  };

  const groups = [
    ["fallback", "Try one of these instead"],
    ["topics", result.query ? "Styles, collections and occasions" : "Start with"],
    ["designs", "Designs"],
    ["all", null],
  ];

  const list = (
    <>
      <span className="sr-only" role="status" aria-live="polite">
        {!expanded
          ? ""
          : result.query && options.length === 0
            ? `No matches found for ${result.query}.${shown.length ? ` ${shown.length} other suggestions.` : ""}`
            : `${shown.length} ${shown.length === 1 ? "suggestion" : "suggestions"}. Use the arrow keys to choose.`}
      </span>
      <div
        id={listId}
        role="listbox"
        aria-label="Search suggestions"
        hidden={!expanded}
        className="absolute top-full right-0 left-0 z-30 mt-1 max-h-[min(70vh,32rem)] overflow-y-auto border border-ink/20 bg-paper-raised py-2 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25)]"
      >
        {result.query && options.length === 0 && (
          <p className="px-4 pt-2 pb-3">
            <span className="block font-semibold text-ink">No matches found for “{result.query}”</span>
            <span className="block text-sm text-ink-muted">No patterns use that word yet. Check the spelling, or start from one of these.</span>
          </p>
        )}
        {groups.map(([group, heading]) => {
          const items = shown.map((option, index) => ({ option, index })).filter(({ option }) => option.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} role="group" aria-label={heading ?? "All results"} className={group === "all" || group === "fallback" ? "mt-1 border-t border-rule pt-1" : ""}>
              {heading && <p className="px-4 pt-2 pb-1 text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">{heading}</p>}
              {items.map(({ option, index }) => (
                <div
                  key={option.key}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === active}
                  // mousedown, not click: keeps focus in the box until chosen.
                  onMouseDown={(event) => {
                    event.preventDefault();
                    choose(option);
                  }}
                  onMouseMove={() => index !== active && setActive(index)}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 px-4 py-1.5 ${index === active ? "bg-terracotta/10" : ""}`}
                >
                  {option.image && (
                    <Image
                      src={option.image.src}
                      alt=""
                      width={40}
                      height={40}
                      sizes="40px"
                      loading="eager"
                      unoptimized={option.image.src.endsWith(".svg")}
                      className="size-10 shrink-0 bg-paper-deep object-cover"
                    />
                  )}
                  <span className="min-w-0">
                    <span className={`block truncate ${option.group === "all" ? "font-semibold text-terracotta" : "text-ink"}`}>{option.label}</span>
                    {option.meta && <span className="block truncate text-sm text-ink-muted">{option.meta}</span>}
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );

  return { inputProps, list, close };
}
