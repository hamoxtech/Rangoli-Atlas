"use client";

import { useId } from "react";

/**
 * Checkbox groups built from data/explore.json. Each option shows how many
 * designs it would give, so visitors can see dead ends before clicking.
 * Rendered twice (desktop sidebar, mobile dialog), so ids are namespaced.
 */
export default function FilterPanel({ config, state, facets, onToggle }) {
  const prefix = useId();

  return (
    <div className="space-y-8">
      {config.filters.map((group) => {
        const hintId = `${prefix}-${group.id}-hint`;
        return (
          <fieldset key={group.id} aria-describedby={group.hint ? hintId : undefined}>
            <legend className="eyebrow">{group.label}</legend>
            {group.hint && (
              <p id={hintId} className="mt-1 text-xs leading-snug text-ink-muted">
                {group.hint}
              </p>
            )}
            <ul className="mt-3 space-y-0.5">
              {group.options.map((option) => {
                const id = `${prefix}-${group.id}-${option.id}`;
                const checked = state.filters[group.id].includes(option.id);
                const count = facets[group.id][option.id];
                return (
                  <li key={option.id}>
                    <label
                      htmlFor={id}
                      className={`flex min-h-10 cursor-pointer items-center gap-3 text-[0.95rem] ${
                        count === 0 && !checked ? "text-ink-muted/70" : "text-ink"
                      }`}
                    >
                      <input
                        id={id}
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggle(group.id, option.id)}
                        className="size-[1.15rem] shrink-0 cursor-pointer accent-terracotta"
                      />
                      <span className="flex-1">{option.label}</span>
                      <span className="text-sm text-ink-muted tabular-nums" aria-hidden="true">
                        {count}
                      </span>
                      <span className="sr-only">, {count} {count === 1 ? "design" : "designs"}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}
    </div>
  );
}
