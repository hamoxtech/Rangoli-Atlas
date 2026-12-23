/**
 * Static pagination for listing pages (styles, occasions, collections).
 * Page 1 lives at the listing's own URL; later pages at <base>/page/<n>.
 * Each page is a real, prerendered, crawlable URL, so every design stays
 * linked from its listings however large the library grows. Pure.
 */
export const LISTING_PAGE_SIZE = 48; // fills 2, 3 or 4 columns evenly

export function pageCount(total, size = LISTING_PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / size));
}

export function pagePath(basePath, page) {
  return page <= 1 ? basePath : `${basePath}/page/${page}`;
}

/**
 * Page number from the optional catch-all segment: undefined → 1,
 * ["page", "2"] → 2. Anything else (including /page/1, which would duplicate
 * the listing's own URL) → null, i.e. not found.
 */
export function parsePageSegment(segment, total, size = LISTING_PAGE_SIZE) {
  if (segment === undefined || segment.length === 0) return 1;
  if (segment.length !== 2 || segment[0] !== "page" || !/^[1-9]\d*$/.test(segment[1])) return null;
  const page = Number(segment[1]);
  return page >= 2 && page <= pageCount(total, size) ? page : null;
}

/** Static params for every page of one listing (page 1 = no segment). */
export function pageSegments(total, size = LISTING_PAGE_SIZE) {
  return Array.from({ length: pageCount(total, size) }, (_, index) => (index === 0 ? [] : ["page", String(index + 1)]));
}

/** One page of items plus what the page needs to describe itself. */
export function paginate(items, page, size = LISTING_PAGE_SIZE) {
  const pages = pageCount(items.length, size);
  const start = (page - 1) * size;
  return { items: items.slice(start, start + size), page, pages, start, total: items.length };
}

/** " (page 2 of 3)" for titles; "" on page 1 or single-page listings. */
export function pageSuffix(page, pages) {
  return page > 1 ? ` (page ${page} of ${pages})` : "";
}
