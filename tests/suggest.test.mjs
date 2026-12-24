import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { suggest } from "../lib/suggest.js";

const record = (slug, title, extra = "") => ({
  slug,
  title,
  categoryName: "Pulli Kolam",
  difficulty: "beginner",
  searchNumbers: [],
  searchText: `${title} ${slug} ${extra}`.toLowerCase(),
});
const topic = (id, kind, label, count, aliases = []) => ({ id, kind, label, count, aliases, href: `/${id.replace(":", "/")}` });

const data = {
  records: [
    record("lamp-on-a-lotus", "Lamp on a lotus", "diwali"),
    record("lotus-pookalam", "Lotus pookalam", "onam"),
    record("peacock-pair", "Pair of peacocks", "bird"),
    record("blue-lotus-ring", "Ring of blue lotuses"),
  ],
  topics: [
    topic("category:pulli-kolam", "Style", "Pulli Kolam", 20, ["Kolangal"]),
    topic("collection:peacock", "Collection", "Peacock rangoli", 4),
    topic("occasion:pongal", "Occasion", "Pongal", 15),
    topic("collection:30-days", "Collection", "30 Days of Margazhi", 30, ["30 Days of Margazhi Kolam"]),
  ],
  popular: ["collection:30-days", "category:pulli-kolam", "occasion:missing"],
};

describe("search suggestions", () => {
  it("offers the start-with picks before anything is typed, skipping unknown ones", () => {
    const result = suggest("  ", data);
    assert.deepEqual(result.topics.map((t) => t.id), ["collection:30-days", "category:pulli-kolam"]);
    assert.equal(result.designs.length, 0);
  });

  it("matches styles, collections and occasions by word prefix and alias", () => {
    assert.deepEqual(suggest("pul", data).topics.map((t) => t.label), ["Pulli Kolam"]);
    assert.deepEqual(suggest("kolang", data).topics.map((t) => t.label), ["Pulli Kolam"], "alias");
    assert.deepEqual(suggest("marg", data).topics.map((t) => t.label), ["30 Days of Margazhi"]);
    assert.deepEqual(suggest("ollam", data).topics, [], "not mid-word");
  });

  it("puts title-start matches before other matches", () => {
    const result = suggest("lotus", data);
    assert.deepEqual(result.designs.map((d) => d.slug), ["lotus-pookalam", "lamp-on-a-lotus", "blue-lotus-ring"]);
    assert.equal(result.total, 3);
  });

  it("finds designs by tag or occasion text, like Explore's search", () => {
    assert.deepEqual(suggest("diwali", data).designs.map((d) => d.slug), ["lamp-on-a-lotus"]);
  });

  it("limits how many it shows but reports the full total", () => {
    const result = suggest("o", data, { designLimit: 2 });
    assert.equal(result.designs.length, 2);
    assert.equal(result.total, 4);
  });

  it("returns nothing for no match, and copes with no data yet", () => {
    assert.deepEqual(suggest("zzz", data).designs, []);
    assert.deepEqual(suggest("lotus", null), { query: "", topics: [], designs: [], total: 0 });
  });
});
