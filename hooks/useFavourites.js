"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  addFavourite,
  getServerSnapshot,
  getSnapshot,
  removeFavourite,
  subscribe,
} from "@/lib/favourites-store";

/**
 * Saved designs, persisted in localStorage. No account needed.
 *
 * During prerendering and the first client render this returns an empty list
 * (there is no localStorage on the server); `isReady` tells callers when the
 * real list has loaded so they can avoid flashing an empty state.
 */
export function useFavourites() {
  const favourites = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isReady = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const isFavourite = useCallback((slug) => favourites.includes(slug), [favourites]);

  const toggleFavourite = useCallback(
    (slug) => (favourites.includes(slug) ? removeFavourite(slug) : addFavourite(slug)),
    [favourites],
  );

  return {
    favourites,
    isReady,
    isFavourite,
    toggleFavourite,
    removeFavourite,
  };
}
