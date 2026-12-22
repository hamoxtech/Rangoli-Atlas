"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseState, serializeState } from "@/lib/explore";

const SEARCH_URL_DELAY = 300;

/**
 * Explore state, kept in the URL so a filtered view can be bookmarked,
 * shared, and restored after visiting a design.
 *
 * - Filters, sort and page: the URL is the source of truth. Changes are
 *   written with history.replaceState, which Next.js syncs into
 *   useSearchParams without a server round trip.
 * - Search text: held locally so results update on every keystroke, and
 *   written to the URL after a short pause.
 * - If the URL changes from elsewhere (e.g. a link to ?difficulty=beginner
 *   while this page is kept alive in the background), the search box follows.
 */
export function useExploreState(config) {
  const searchParams = useSearchParams();
  const urlState = useMemo(() => parseState(searchParams, config), [searchParams, config]);

  const [query, setQuery] = useState(urlState.q);
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlState.q);
  // Queries this hook wrote itself, so their arrival isn't mistaken for an outside change.
  const [ownQueries, setOwnQueries] = useState([]);

  // Adjusting state during render (not in an effect) is React's recommended
  // way to respond to a changed input without an extra render pass.
  if (urlState.q !== seenUrlQuery) {
    setSeenUrlQuery(urlState.q);
    const latest = ownQueries.at(-1);
    if (urlState.q === latest) {
      setOwnQueries([latest]); // URL has caught up; forget older writes
    } else if (!ownQueries.includes(urlState.q)) {
      setQuery(urlState.q); // changed by a link or navigation, not by typing here
    }
  }

  const queryChanged = query.trim() !== urlState.q.trim();
  const state = useMemo(
    () => ({ ...urlState, q: query, page: queryChanged ? 1 : urlState.page }),
    [urlState, query, queryChanged],
  );

  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const writeUrl = useCallback(
    (next) => {
      clearTimeout(timer.current);
      const qs = serializeState(next, config);
      const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      if (url !== window.location.pathname + window.location.search) {
        setOwnQueries((previous) => [...previous.slice(-9), next.q.trim()]);
        window.history.replaceState(null, "", url);
      }
    },
    [config],
  );

  /** Replace filters, sort or page (and flush any pending search text). */
  const update = useCallback((next) => writeUrl(next), [writeUrl]);

  const updateQuery = useCallback(
    (value) => {
      setQuery(value);
      clearTimeout(timer.current);
      const next = { ...urlState, q: value, page: 1 };
      // Clearing is a deliberate action: write it straight away.
      if (!value.trim()) writeUrl(next);
      else timer.current = setTimeout(() => writeUrl(next), SEARCH_URL_DELAY);
    },
    [urlState, writeUrl],
  );

  return { state, update, updateQuery };
}
