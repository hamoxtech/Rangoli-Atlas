/** Listing-page pagination (lib/pagination.js). Run with `npm test`. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LISTING_PAGE_SIZE, pageCount, pagePath, pageSegments, paginate, pageSuffix, parsePageSegment } from "../lib/pagination.js";

const N = LISTING_PAGE_SIZE;

describe("listing pagination", () => {
  it("puts page 1 at the listing URL and later pages under /page/N", () => {
    assert.equal(pagePath("/categories/sikku-kolam", 1), "/categories/sikku-kolam");
    assert.equal(pagePath("/categories/sikku-kolam", 3), "/categories/sikku-kolam/page/3");
  });

  it("counts pages, never fewer than one", () => {
    assert.equal(pageCount(0), 1);
    assert.equal(pageCount(N), 1);
    assert.equal(pageCount(N + 1), 2);
    assert.equal(pageCount(5 * N), 5);
  });

  it("accepts only real page numbers", () => {
    const total = 2 * N + 1; // 3 pages
    assert.equal(parsePageSegment(undefined, total), 1);
    assert.equal(parsePageSegment(["page", "2"], total), 2);
    assert.equal(parsePageSegment(["page", "3"], total), 3);
    for (const bad of [["page", "1"], ["page", "4"], ["page", "0"], ["page", "02"], ["page", "x"], ["page"], ["p", "2"], ["page", "2", "x"]]) {
      assert.equal(parsePageSegment(bad, total), null, bad.join("/"));
    }
    assert.equal(parsePageSegment(["page", "2"], N), null, "single-page listing has no page 2");
  });

  it("generates params for every page and splits items without gaps or overlap", () => {
    const items = Array.from({ length: 2 * N + 5 }, (_, i) => i);
    const segments = pageSegments(items.length);
    assert.deepEqual(segments, [[], ["page", "2"], ["page", "3"]]);
    const seen = segments.flatMap((segment) => paginate(items, parsePageSegment(segment, items.length)).items);
    assert.deepEqual(seen, items);
    assert.equal(paginate(items, 3).start, 2 * N);
    assert.equal(pageSuffix(1, 3), "");
    assert.equal(pageSuffix(2, 3), " (page 2 of 3)");
  });
});
