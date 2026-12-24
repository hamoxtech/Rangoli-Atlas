import { matchesQuery } from "./explore.js";

/**
 * Search suggestions: what is available that matches what someone is
 * typing. Pure (no imports beyond explore.js), so it is unit-tested.
 *
 * - Nothing typed: the "start with" picks (popular styles and collections).
 * - Typed: styles, collections and occasions whose name or alias has a word
 *   starting with each typed word, then designs matching the same rules as
 *   Explore's search, best matches first.
 */
const normalise = (text) => text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
const words = (text) => normalise(text).split(/[^a-z0-9]+/).filter(Boolean);

/** Every typed word starts some word of the text ("pul ko" → "Pulli Kolam"). */
function prefixMatch(text, tokens) {
  const have = words(text);
  return tokens.every((token) => have.some((word) => word.startsWith(token)));
}

/** Lower is better. */
function designRank(record, query, tokens) {
  const title = normalise(record.title);
  if (title === query) return 0;
  if (title.startsWith(query)) return 1;
  if (prefixMatch(record.title, tokens)) return 2;
  if (title.includes(query)) return 3;
  return 4; // matched description, tags, style, occasion…
}

export function suggest(query, data, { topicLimit = 4, designLimit = 6 } = {}) {
  if (!data) return { query: "", topics: [], designs: [], total: 0 };
  const q = normalise(query.trim());
  if (!q) {
    const byId = new Map(data.topics.map((topic) => [topic.id, topic]));
    return { query: "", topics: data.popular.map((id) => byId.get(id)).filter(Boolean), designs: [], total: 0 };
  }
  const tokens = words(q);
  const topics = tokens.length === 0 ? [] : data.topics
    .filter((topic) => [topic.label, ...topic.aliases].some((text) => prefixMatch(text, tokens)))
    // Styles first, then bigger pages.
    .sort((a, b) => Number(b.kind === "Style") - Number(a.kind === "Style") || b.count - a.count)
    .slice(0, topicLimit);
  const matches = data.records.filter((record) => matchesQuery(record, q));
  const designs = matches
    .map((record, index) => ({ record, index, rank: designRank(record, q, tokens) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, designLimit)
    .map(({ record }) => record);
  return { query: query.trim(), topics, designs, total: matches.length };
}
