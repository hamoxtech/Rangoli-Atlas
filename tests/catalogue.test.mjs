/**
 * Which listing pages exist (lib/catalogue.js): no empty pages, no pages
 * that duplicate another page's designs.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { MIN_COLLECTION_DESIGNS, matchesRule, planPages, publishedSlugs } from "../lib/catalogue.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const data = { designs: load("designs"), categories: load("categories"), occasions: load("occasions"), collections: load("collections") };

const d = (slug, extra = {}) => ({ slug, category: "a", difficulty: "beginner", palette: "white", occasions: [], ...extra });
const kinds = new Map([["pongal", "festival"], ["everyday", "daily"]]);

describe("collection rules", () => {
  it("match each rule key", () => {
    const design = d("x", { motifs: ["floral"], regions: ["kerala"], occasions: ["pongal"], palette: "colour" });
    assert.ok(matchesRule(design, { difficulty: "beginner" }, kinds));
    assert.ok(matchesRule(design, { category: "a" }, kinds));
    assert.ok(matchesRule(design, { palette: "colour" }, kinds));
    assert.ok(matchesRule(design, { motif: "floral" }, kinds));
    assert.ok(matchesRule(design, { region: "kerala" }, kinds));
    assert.ok(matchesRule(design, { occasionKind: "festival" }, kinds));
    assert.ok(!matchesRule(design, { occasionKind: "daily" }, kinds));
    assert.ok(!matchesRule(d("y"), { motif: "floral" }, kinds), "missing motifs never match");
    assert.ok(matchesRule(d("t", { tags: ["urli", "floating-flowers"] }), { tag: "urli" }, kinds));
    assert.ok(!matchesRule(d("u"), { tag: "urli" }, kinds), "missing tags never match");
    assert.ok(matchesRule(d("k"), { guide: true }, kinds, new Set(["k"])), "has a guide");
    assert.ok(!matchesRule(d("k"), { guide: true }, kinds), "no guide without guides data");
    assert.ok(matchesRule(d("g", { grid: { type: "staggered" } }), { arrangement: "idukku-pulli" }, kinds));
    assert.ok(!matchesRule(d("h", { grid: null }), { arrangement: "ner-pulli" }, kinds));
  });
});

describe("page plan", () => {
  const base = {
    categories: [{ slug: "a", name: "A" }, { slug: "empty", name: "Empty" }],
    occasions: [{ slug: "pongal", name: "Pongal", kind: "festival" }],
  };

  it("publishes styles and occasions only when they have designs", () => {
    const plan = planPages({ ...base, designs: [d("1", { occasions: ["pongal"] })], collections: [] });
    assert.deepEqual(plan.categories.map((p) => [p.slug, p.published]), [["a", true], ["empty", false]]);
    assert.equal(plan.occasions[0].published, true);
  });

  it(`needs ${MIN_COLLECTION_DESIGNS} designs for a collection`, () => {
    const designs = [d("1"), d("2", { category: "b" }), d("3", { category: "b", difficulty: "advanced" })];
    const short = planPages({ ...base, designs, collections: [{ slug: "c", name: "C", match: { difficulty: "beginner" } }] });
    assert.equal(short.collections[0].published, false);
    assert.match(short.collections[0].reason, /2 of 3/);
  });

  it("refuses a collection with exactly the same designs as an existing page", () => {
    const designs = [d("1"), d("2"), d("3")]; // all category "a", all beginner
    const plan = planPages({ ...base, designs, collections: [{ slug: "easy", name: "Easy", match: { difficulty: "beginner" } }] });
    assert.equal(plan.collections[0].published, false);
    assert.match(plan.collections[0].reason, /same designs as the "A" page/);
  });

  it("refuses the second of two collections with the same designs", () => {
    const designs = [d("1"), d("2"), d("3"), d("4", { difficulty: "advanced" })];
    const collections = [
      { slug: "easy", name: "Easy", match: { difficulty: "beginner" } },
      { slug: "white", name: "White", designs: ["1", "2", "3"] },
    ];
    const plan = planPages({ ...base, designs, collections });
    assert.deepEqual(plan.collections.map((p) => p.published), [true, false]);
  });

  it("keeps curated order for hand-picked collections", () => {
    const designs = [d("1"), d("2"), d("3"), d("4", { category: "b" })];
    const plan = planPages({ ...base, designs, collections: [{ slug: "pick", name: "Pick", designs: ["4", "2", "1"] }] });
    assert.deepEqual(plan.collections[0].designs.map((x) => x.slug), ["4", "2", "1"]);
  });
});

describe("the real catalogue", () => {
  const plan = planPages(data);
  const pages = publishedSlugs(plan);

  it("never publishes an empty or duplicate page", () => {
    const seen = new Set();
    for (const page of [...plan.categories, ...plan.occasions, ...plan.collections].filter((p) => p.published)) {
      assert.ok(page.designs.length > 0, page.slug);
      const key = page.designs.map((x) => x.slug).sort().join(" ");
      assert.ok(!seen.has(key), `${page.slug} duplicates another page`);
      seen.add(key);
    }
  });

  it("publishes every style that has designs, and only those", () => {
    for (const category of data.categories) {
      const has = data.designs.some((design) => design.category === category.slug);
      assert.equal(pages.categories.has(category.slug), has, category.slug);
    }
  });

  it("explains every collection it holds back", () => {
    for (const page of plan.collections) assert.equal(page.published, page.reason === null, page.slug);
  });
});
