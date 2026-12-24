"use client";

import { useState } from "react";
import { useSeriesProgress } from "@/hooks/useSeriesProgress";

/**
 * "12 / 30 designs completed", a bar, what is left, and a reset with an
 * inline confirmation. Counts only designs that are in the series. Space is
 * reserved before the saved progress loads, so nothing jumps.
 */
export default function SeriesProgress({ series, slugs, label = "designs" }) {
  const { completed, isReady, reset } = useSeriesProgress(series);
  const [confirming, setConfirming] = useState(false);
  const inSeries = new Set(slugs);
  const done = completed.filter((slug) => inSeries.has(slug)).length;
  const total = slugs.length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <section aria-labelledby="progress-heading" className="border border-rule bg-paper-raised p-5 sm:p-6">
      <h2 id="progress-heading" className="eyebrow">
        Your progress
      </h2>
      <div className={`mt-3 min-h-[5.5rem] transition-opacity ${isReady ? "opacity-100" : "opacity-0"}`} aria-hidden={!isReady}>
        <p className="font-display text-3xl leading-none">
          {done} / {total} <span className="font-sans text-base text-ink-muted">{label} completed</span>
        </p>
        <div
          role="progressbar"
          aria-label="Designs completed"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          className="mt-4 h-2 bg-rule"
        >
          <div className="h-full bg-terracotta transition-[width]" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          {done === total ? "All done. A beautiful month of kolams." : `${total - done} to go.`} Saved on this device only.
        </p>
      </div>
      {isReady && done > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {confirming ? (
            <>
              <span>Clear all {done} completed?</span>
              <button
                type="button"
                onClick={() => {
                  reset();
                  setConfirming(false);
                }}
                className="min-h-10 font-semibold text-terracotta underline underline-offset-4"
              >
                Yes, reset
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="min-h-10 underline underline-offset-4">
                Cancel
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="min-h-10 text-ink-muted underline underline-offset-4 hover:text-terracotta">
              Reset progress
            </button>
          )}
        </div>
      )}
    </section>
  );
}
