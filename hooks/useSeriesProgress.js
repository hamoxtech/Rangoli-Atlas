"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { getServerSnapshot, getSnapshot, resetSeries, setCompleted, subscribe } from "@/lib/progress-store";

const NONE = Object.freeze([]);

/**
 * Completed designs for one series, persisted in localStorage.
 * Before hydration (and on the server) nothing is completed and `isReady` is
 * false, so callers can hold back counts instead of flashing "0 completed".
 */
export function useSeriesProgress(series) {
  const all = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isReady = useSyncExternalStore(subscribe, () => true, () => false);
  const completed = all[series] ?? NONE;
  const completedSet = useMemo(() => new Set(completed), [completed]);

  const isCompleted = useCallback((slug) => completedSet.has(slug), [completedSet]);
  const toggle = useCallback((slug) => setCompleted(series, slug, !completedSet.has(slug)), [series, completedSet]);
  const reset = useCallback(() => resetSeries(series), [series]);

  return { completed, isReady, isCompleted, toggle, reset };
}
