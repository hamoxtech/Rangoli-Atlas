import { getExploreRecords } from "@/lib/data";

/**
 * Static JSON built from data/*.json at build time (no request data is read,
 * so Next.js prerenders it). See SEARCH_INDEX_PATH in lib/routes.js.
 */
export function GET() {
  return Response.json({ records: getExploreRecords() });
}
