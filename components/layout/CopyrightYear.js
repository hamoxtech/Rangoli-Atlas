import { cacheLife } from "next/cache";

/**
 * The year, read when the page is prerendered. Cache Components only allows
 * reading the current time inside "use cache". The "max" profile (revalidate
 * every 30 days) keeps pages effectively static; the default profile would
 * regenerate every page every 15 minutes just for this.
 */
export default async function CopyrightYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}
