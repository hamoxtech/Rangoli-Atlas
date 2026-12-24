import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { mergeRepeats } from "../scripts/rangoli/phrases.mjs";
import { planPages } from "../lib/catalogue.js";
import { designDescription } from "../lib/seo.js";
import { checkSeo, validateContent } from "../lib/validate-data.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const content = {
  families: read("families"),
  categories: read("categories"),
  occasions: read("occasions"),
  designs: read("designs"),
  collections: read("collections"),
  home: read("home"),
  explore: read("explore"),
  guides: read("guides"),
};

/** Error text from validateContent ("" when valid); it throws on errors. */
function errorsOf(data) {
  try {
    validateContent(data);
    return "";
  } catch (error) {
    return error.message;
  }
}

describe("ring descriptions", () => {
  it("merges neighbouring identical shapes", () => {
    assert.deepEqual(mergeRepeats(["a six-pointed star", "a six-pointed star"]), ["two six-pointed stars"]);
    assert.deepEqual(mergeRepeats(["a ring of twelve lotus petals", "a ring of twelve lotus petals", "a coloured band"]), ["two rings of twelve lotus petals", "a coloured band"]);
    assert.deepEqual(mergeRepeats(["a band", "a star", "a band"]), ["a band", "a star", "a band"], "not neighbours");
    assert.deepEqual(mergeRepeats(["eight pairs of leaves", "eight pairs of leaves"]), ["eight pairs of leaves", "eight pairs of leaves"], "counted phrases left alone");
  });

  it("no published description or alt text repeats a shape twice in a row", () => {
    for (const design of content.designs) {
      for (const text of [design.description, design.artwork.alt]) {
        assert.doesNotMatch(text, /\b(an? [a-z0-9 -]{4,40}?)(, | and )\1\b/i, design.slug);
      }
    }
  });
});

describe("occasion landing pages", () => {
  it("an occasion served by a collection gets no page of its own", () => {
    const plan = planPages(content);
    const margazhi = plan.occasions.find((page) => page.slug === "margazhi");
    assert.equal(margazhi.published, false);
    assert.equal(margazhi.landing.collection, "30-days-of-margazhi-kolam");
    assert.ok(plan.collections.find((page) => page.slug === "30-days-of-margazhi-kolam").published);
  });

  it("rejects a landing collection that misses designs tagged with the occasion", () => {
    const designs = content.designs.map((design) => (design.slug === "lamp-on-a-lotus" ? { ...design, occasions: [...design.occasions, "margazhi"] } : design));
    assert.match(errorsOf({ ...content, designs }), /"lamp-on-a-lotus" is tagged margazhi/);
  });

  it("rejects an unknown landing collection", () => {
    const occasions = content.occasions.map((o) => (o.slug === "margazhi" ? { ...o, landing: { collection: "nope" } } : o));
    assert.match(errorsOf({ ...content, occasions }), /unknown collection "nope"/);
  });
});

describe("search titles and descriptions", () => {
  it("checks seo blocks", () => {
    assert.deepEqual(checkSeo(undefined, "x"), []);
    assert.deepEqual(checkSeo({ title: "Pongal Rangoli Designs", description: "Short." }, "x"), []);
    assert.match(checkSeo({ title: "Pongal | Rangoli Atlas" }, "x")[0], /site name/);
    assert.match(checkSeo({ description: "x".repeat(161) }, "x")[0], /161 characters/);
    assert.match(checkSeo({ keywords: "a" }, "x")[0], /unknown field/);
  });

  it("every seo block in the data is valid and every page title is unique", () => {
    assert.equal(errorsOf(content), "");
    const titles = [...content.categories, ...content.occasions, ...content.collections].map((item) => item.seo?.title).filter(Boolean);
    assert.equal(new Set(titles).size, titles.length);
  });

  it("design descriptions lead with their day in a series and stay within 160 characters", () => {
    const design = content.designs.find((item) => item.slug === "woven-twenty");
    const text = designDescription(design, "Sikku Kolam", "Beginner", [{ unit: "Day", day: 8, name: "30 Days of Margazhi" }]);
    assert.match(text, /^Day 8 of 30 Days of Margazhi\. Sikku Kolam, 5-dot grid/);
    assert.ok(text.length <= 160);
    assert.doesNotMatch(designDescription(design, "Sikku Kolam", "Beginner"), /^Day/);
  });
});
