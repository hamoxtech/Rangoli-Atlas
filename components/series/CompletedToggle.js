"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { useSeriesProgress } from "@/hooks/useSeriesProgress";

/**
 * Marks a design as completed in a series (localStorage, this device only).
 * "card": small toggle under a series card; "labelled": full button on a
 * design page. A real <button> with aria-pressed, never inside a link.
 */
export default function CompletedToggle({ series, slug, title, dayLabel, variant = "card" }) {
  const { isCompleted, isReady, toggle } = useSeriesProgress(series);
  const [status, setStatus] = useState("");
  const done = isCompleted(slug);

  function handleClick() {
    const ok = toggle(slug);
    if (!ok) setStatus("Couldn't save: your browser is blocking storage.");
    else setStatus(done ? `${dayLabel} marked as not completed` : `${dayLabel}, ${title}, marked as completed`);
  }

  const base =
    variant === "labelled"
      ? "min-h-12 w-full justify-center gap-2 border px-5 text-[0.95rem] font-semibold"
      : "min-h-10 gap-1.5 border px-3 text-sm font-medium";

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={!isReady}
        aria-pressed={done}
        aria-label={variant === "card" ? `${done ? "Completed" : "Mark done"}: ${dayLabel}, ${title}` : undefined}
        data-track={done ? "uncomplete_day" : "complete_day"}
        data-track-design={slug}
        className={`relative z-10 inline-flex items-center transition-colors disabled:opacity-50 ${base} ${
          done ? "border-maroon bg-maroon text-paper hover:bg-maroon/90" : "border-ink/25 text-ink hover:border-ink"
        }`}
      >
        <Icon name="check" className={variant === "labelled" ? "size-5" : "size-4"} />
        {variant === "labelled" ? (done ? `${dayLabel} completed` : `Mark ${dayLabel.toLowerCase()} as completed`) : done ? "Completed" : "Mark done"}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {status}
      </span>
    </>
  );
}
