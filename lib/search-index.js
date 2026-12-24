import { SEARCH_INDEX_PATH } from "@/lib/routes";

/**
 * The index file is fetched once per page session and shared. Each reader
 * gets the same promise object on every call (React's use() needs that);
 * after a failed load all three reset, so a later call tries again.
 */
let file = null;
let records = null;
let suggestions = null;

function loadIndexFile() {
  file ??= fetch(SEARCH_INDEX_PATH)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .catch(() => {
      file = records = suggestions = null;
      return null;
    });
  return file;
}

/**
 * The design records, or null if they could not be loaded (e.g. offline and
 * never cached).
 */
export function loadSearchIndex() {
  records ??= loadIndexFile().then((data) => data?.records ?? null);
  return records;
}

/** Records plus styles, collections and occasions, for search suggestions. */
export function loadSuggestionData() {
  suggestions ??= loadIndexFile().then((data) =>
    data ? { records: data.records, topics: data.topics ?? [], popular: data.popular ?? [] } : null,
  );
  return suggestions;
}
