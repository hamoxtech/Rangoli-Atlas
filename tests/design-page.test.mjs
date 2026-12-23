/**
 * Design detail pages: related designs, search/social text, the guides and
 * share images each page links to, and Explore links from the facts list.
 * Run with `npm test`.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DIFFICULTY_LEVELS } from "../constants/designs.js";
import { exploreHrefFor, parseState, toExploreRecord } from "../lib/explore.js";
import { RELATED_WEIGHTS, rankRelated, scoreRelated } from "../lib/related.js";
import { designPath, designShareImagePath } from "../lib/routes.js";
import { META_DESCRIPTION_MAX, clip, designDescription, designTitle } from "../lib/seo.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const publicFile = (src) => new URL(`../public${src}`, import.meta.url);

const designs = load("designs");
const categories = load("categories");
const occasions = load("occasions");
const families = load("families");
const guides = load("guides");
const explore = load("explore");
const categoryName = (slug) => categories.find((c) => c.slug === slug).name;
const difficultyLabel = (id) => DIFFICULTY_LEVELS.find((level) => level.id === id).label;
const rank = (id) => DIFFICULTY_LEVELS.findIndex((level) => level.id === id);

function design(overrides) {
  return {
    slug: "x",
    title: "X",
    category: "sikku-kolam",
    difficulty: "beginner",
    occasions: [],
    grid: { size: 5, dots: 25 },
    description: "A design.",
    ...overrides,
  };
}

describe("related designs", () => {
  it("scores each of the four signals", () => {
    const base = design({ occasions: ["pongal"] });
    const none = scoreRelated(base, design({ slug: "y", category: "pulli-kolam", difficulty: "advanced", grid: { size: 11, dots: 61 } }), rank);
    assert.equal(none.score, 0);
    assert.deepEqual(scoreRelated(base, design({ slug: "y", category: "pulli-kolam", difficulty: "advanced", grid: null }), rank).score, 0);
    const all = scoreRelated(base, design({ slug: "y", occasions: ["pongal", "diwali"] }), rank);
    const w = RELATED_WEIGHTS;
    assert.equal(all.score, w.sameCategory + w.sameGridSize + w.sameDifficulty + w.sharedOccasion);
    assert.deepEqual(all.reasons, ["category", "dots", "difficulty", "occasion"]);
    const near = scoreRelated(base, design({ slug: "y", category: "z", difficulty: "intermediate", grid: { size: 7, dots: 25 } }), rank);
    assert.equal(near.score, w.nearGridSize + w.nextDifficulty);
  });

  it("ranks by score, then closer dot count, then catalogue order, never itself", () => {
    const base = design({ slug: "base" });
    const pool = [
      base,
      design({ slug: "far", category: "other", difficulty: "advanced", grid: { size: 11, dots: 61 } }),
      design({ slug: "tie-far", grid: { size: 5, dots: 13 } }),
      design({ slug: "tie-near", grid: { size: 5, dots: 24 } }),
      design({ slug: "tie-near-later", grid: { size: 5, dots: 24 } }),
    ];
    const slugs = rankRelated(base, pool, { difficultyRank: rank, limit: 10 }).map((r) => r.design.slug);
    assert.deepEqual(slugs, ["tie-near", "tie-near-later", "tie-far", "far"]);
  });

  it("scores arrangement, motif and palette, ignoring the generic geometric motif", () => {
    const w = RELATED_WEIGHTS;
    const base = design({ grid: { size: 5, dots: 19, type: "staggered" }, motifs: ["geometric", "peacock"], palette: "colour" });
    const other = design({ slug: "y", category: "z", difficulty: "advanced", grid: { size: 9, dots: 61, type: "staggered" }, motifs: ["peacock"], palette: "colour" });
    const scored = scoreRelated(base, other, rank);
    assert.equal(scored.score, w.sameArrangement + w.sharedMotif + w.samePalette);
    assert.deepEqual(scored.reasons, ["arrangement", "motif", "palette"]);
    const geometricOnly = scoreRelated(base, { ...other, motifs: ["geometric"], palette: "white", grid: { size: 9, dots: 81, type: "square" } }, rank);
    assert.equal(geometricOnly.score, 0);
  });

  it("saves the last place for a relevant design in another style", () => {
    const base = design({ slug: "base", occasions: ["pongal"] });
    const pool = [base, ...["a", "b", "c", "d"].map((slug) => design({ slug })), design({ slug: "other-style", category: "z", difficulty: "advanced", grid: null, occasions: ["pongal"] })];
    const slugs = rankRelated(base, pool, { difficultyRank: rank, limit: 3 }).map((r) => r.design.slug);
    assert.deepEqual(slugs, ["a", "b", "other-style"]);
  });

  it("gives every real design a full set of distinct, relevant suggestions", () => {
    for (const d of designs) {
      const related = rankRelated(d, designs, { difficultyRank: rank, limit: 4 });
      assert.equal(related.length, Math.min(4, designs.length - 1), d.slug);
      assert.equal(new Set(related.map((r) => r.design.slug)).size, related.length);
      assert.ok(related.every((r) => r.design.slug !== d.slug));
      assert.ok(related.every((r) => r.reasons.length > 0), `${d.slug}: every suggestion shares something`);
    }
  });
});

describe("search and social text", () => {
  it("clips at a word boundary and only when needed", () => {
    assert.equal(clip("short", 10), "short");
    assert.equal(clip("one two three four", 12), "one two…");
    assert.ok(clip("a ".repeat(200), 160).length <= 160);
  });

  it("gives every design a unique title and description that fit search results", () => {
    const titles = new Set();
    const descriptions = new Set();
    for (const d of designs) {
      const title = designTitle(d, categoryName(d.category));
      const description = designDescription(d, categoryName(d.category), difficultyLabel(d.difficulty));
      assert.ok(title.startsWith(d.title));
      assert.ok(description.length <= META_DESCRIPTION_MAX, `${d.slug}: ${description.length}`);
      assert.ok(description.length >= 70, `${d.slug}: description too thin`);
      if (d.grid) assert.match(description, new RegExp(`${d.grid.dots} dots`));
      titles.add(title);
      descriptions.add(description);
    }
    assert.equal(titles.size, designs.length);
    assert.equal(descriptions.size, designs.length);
  });

  it("has artwork alt text and a share image for every design", () => {
    for (const d of designs) {
      assert.ok(d.artwork.alt.length > 20, `${d.slug}: alt text`);
      assert.ok(existsSync(publicFile(designShareImagePath(d.slug))), `${d.slug}: run npm run images`);
      assert.ok(existsSync(publicFile(d.artwork.src)), `${d.slug}: artwork file`);
      assert.equal(designPath(d.slug), `/kolam/${d.slug}`);
    }
  });
});

describe("dot grids and step-by-step guides", () => {
  it("only exist for real designs with a known dot grid", () => {
    for (const [slug, guide] of Object.entries(guides)) {
      const d = designs.find((x) => x.slug === slug);
      assert.ok(d, `${slug}: unknown design`);
      assert.ok(d.grid, `${slug}: guide without a dot grid`);
      assert.ok(guide.steps.length >= 2);
    }
  });

  it("point at files that exist, with alt text", () => {
    for (const [slug, guide] of Object.entries(guides)) {
      for (const image of [guide.dotGrid, ...guide.steps.map((step) => step.image)]) {
        assert.ok(image.src.startsWith(`/artwork/guides/${slug}/`));
        assert.ok(existsSync(publicFile(image.src)), image.src);
        assert.ok(image.alt);
      }
    }
  });

  it("match the design: dot count, and one stage per loop for multi-loop designs", () => {
    for (const [slug, guide] of Object.entries(guides)) {
      const d = designs.find((x) => x.slug === slug);
      assert.match(guide.dotGrid.caption, new RegExp(`^Mark ${d.grid.dots} dots`), slug);
      if (d.loops > 1) assert.equal(guide.steps.length, d.loops, slug);
      const last = guide.steps.at(-1).body;
      assert.match(last, new RegExp(`${d.grid.dots} dots`), `${slug}: last step closes the design`);
      const dotsInGrid = (readFileSync(publicFile(guide.dotGrid.src), "utf8").match(/<circle /g) ?? []).length;
      assert.equal(dotsInGrid, d.grid.dots, `${slug}: dot grid draws every dot`);
    }
  });
});

describe("Explore links from the facts list", () => {
  const lookups = { categories, occasions, families, difficulties: DIFFICULTY_LEVELS };

  it("link each design to a filter that includes it", () => {
    for (const d of designs) {
      const record = toExploreRecord(d, lookups);
      for (const group of d.grid ? ["difficulty", "dots"] : ["difficulty"]) {
        const href = exploreHrefFor(record, group, explore);
        assert.ok(href, `${d.slug}: ${group}`);
        const state = parseState(new URLSearchParams(href.split("?")[1]), explore);
        assert.equal(state.filters[group].length, 1);
      }
    }
  });

  it("send off-list grid sizes to Other", () => {
    const record = toExploreRecord(designs.find((d) => d.grid?.size === 4), lookups);
    assert.equal(exploreHrefFor(record, "dots", explore), "/designs?dots=other");
    const five = toExploreRecord(designs.find((d) => d.grid.size === 5), lookups);
    assert.equal(exploreHrefFor(five, "dots", explore), "/designs?dots=5");
  });
});
