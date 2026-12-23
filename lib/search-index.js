import { SEARCH_INDEX_PATH } from "@/lib/routes";

let pending = null;

/**
 * Loads the design index once per page session and shares the promise, so
 * components can read it with React's use(). Resolves to the records, or to
 * null if it could not be loaded (e.g. offline and never cached); a later
 * call then tries again.
 */
export function loadSearchIndex() {
  pending ??= fetch(SEARCH_INDEX_PATH)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((data) => data.records)
    .catch(() => {
      pending = null;
      return null;
    });
  return pending;
}
