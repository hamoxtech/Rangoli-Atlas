import { getExploreRecords, getSearchTopics } from "@/lib/data";

/**
 * Static JSON built from data/*.json at build time (no request data is read,
 * so Next.js prerenders it). See SEARCH_INDEX_PATH in lib/routes.js.
 * "topics" and "popular" feed the search suggestions (lib/suggest.js).
 */
export function GET() {
  return Response.json({ records: getExploreRecords(), ...getSearchTopics() });
}
