/**
 * Data access layer. The only module that imports from /data. Pages and
 * components call these getters so the storage format can change (e.g. split
 * files, generated indexes) without touching UI code.
 */
import familiesData from "@/data/families.json";
import categoriesData from "@/data/categories.json";
import occasionsData from "@/data/occasions.json";
import designsData from "@/data/designs.json";
import collectionsData from "@/data/collections.json";
import homeData from "@/data/home.json";
import exploreData from "@/data/explore.json";
import guidesData from "@/data/guides.json";
import { DIFFICULTY_LEVELS, MOTIFS, REGIONS, SHAPES } from "@/constants/designs";
import { cardImage } from "@/lib/artwork";
import { exploreHrefFor, toExploreRecord } from "@/lib/explore";
import { rankRelated } from "@/lib/related";
import { planPages } from "@/lib/catalogue";
import { validateContent } from "@/lib/validate-data";

validateContent({
  families: familiesData,
  categories: categoriesData,
  occasions: occasionsData,
  designs: designsData,
  collections: collectionsData,
  home: homeData,
  explore: exploreData,
  guides: guidesData,
});

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const difficultyRank = (design) =>
  DIFFICULTY_LEVELS.findIndex((level) => level.id === design.difficulty);
// Easiest first, then smaller grids first: the order a learner would follow.
const byLearningOrder = (a, b) =>
  difficultyRank(a) - difficultyRank(b) || (a.grid?.dots ?? 0) - (b.grid?.dots ?? 0);

const families = [...familiesData].sort(byOrder);
const categories = [...categoriesData].sort(byOrder);
const occasions = [...occasionsData].sort(byOrder);
const designs = [...designsData].sort(byLearningOrder);

/* ---------- Taxonomy ---------- */

export function getFamilies() {
  return families;
}

export function getCategories() {
  return categories;
}

export function getCategory(slug) {
  return categories.find((category) => category.slug === slug) ?? null;
}

export function getOccasion(slug) {
  return occasions.find((occasion) => occasion.slug === slug) ?? null;
}

/* ---------- Designs ---------- */

export function getDesigns() {
  return designs;
}

export function getDesign(slug) {
  return designs.find((design) => design.slug === slug) ?? null;
}

export function getDesignsByCategory(categorySlug) {
  return designs.filter((design) => design.category === categorySlug);
}

export function getDesignsByOccasion(occasionSlug) {
  return designs.filter((design) => design.occasions.includes(occasionSlug));
}

function getDesignsByDifficulty(difficulty) {
  return designs.filter((design) => design.difficulty === difficulty);
}

/** Other designs to suggest on a design page: same category first. */
/**
 * Designs to draw next: same style, similar dot grid, similar difficulty and
 * shared occasions, scored in lib/related.js.
 */
export function getRelatedDesigns(design, limit = 3) {
  const rank = (id) => DIFFICULTY_LEVELS.findIndex((level) => level.id === id);
  return rankRelated(design, designs, { difficultyRank: rank, limit }).map((entry) => entry.design);
}

/** Dot grid and step-by-step guide, or null when the structure isn't documented. */
export function getDesignGuide(slug) {
  return guidesData[slug] ?? null;
}

/* ---------- Which listing pages exist (lib/catalogue.js) ---------- */

const pagePlan = planPages({ designs, categories, occasions, collections: collectionsData });
const published = (pages) => pages.filter((page) => page.published);

/** Styles that have designs (each has a page). */
export function getPublishedCategories() {
  return published(pagePlan.categories).map((page) => page.item);
}

/** Styles not in the atlas yet: listed as text, never linked or given a page. */
export function getUpcomingCategories() {
  return pagePlan.categories.filter((page) => !page.published).map((page) => page.item);
}

/** Occasions that have designs (each has a page). */
export function getPublishedOccasions() {
  return published(pagePlan.occasions).map((page) => page.item);
}

export function isCategoryPublished(slug) {
  return pagePlan.categories.some((page) => page.slug === slug && page.published);
}

export function isOccasionPublished(slug) {
  return pagePlan.occasions.some((page) => page.slug === slug && page.published);
}

/** Family wording for page titles: "Kolam", "Rangoli" or "Rangoli and Kolam". */
export function familyWording(list) {
  const names = families
    .filter((family) => list.some((design) => getCategory(design.category).family === family.slug))
    .map((family) => family.name);
  return names.length === 1 ? names[0] : "Rangoli and Kolam";
}

function toCollection(page) {
  const kind = familyWording(page.designs);
  return {
    ...page.item,
    title: page.item.title.replace("{kind}", kind),
    designs: page.designs,
    count: page.designs.length,
  };
}

/** Collections that passed the publishing rules, with their designs. */
export function getCollections() {
  return published(pagePlan.collections).map(toCollection);
}

export function getCollection(slug) {
  const page = pagePlan.collections.find((item) => item.slug === slug && item.published);
  return page ? toCollection(page) : null;
}

/** Published collections a design belongs to. */
export function getCollectionsForDesign(designSlug) {
  return getCollections().filter((collection) => collection.designs.some((design) => design.slug === designSlug));
}

/* ---------- Cross-links between listing pages ---------- */

/**
 * Links from a listing to the styles, occasions and collections its designs
 * also appear in, with how many of *these* designs each holds. Only
 * published pages; empty links are dropped.
 */
export function linksWithin(list) {
  const slugs = new Set(list.map((design) => design.slug));
  const count = (designsOf) => designsOf.filter((design) => slugs.has(design.slug)).length;
  const links = (items, base, designsOf) =>
    items
      .map((item) => ({ label: item.name, href: `/${base}/${item.slug}`, count: count(designsOf(item)) }))
      .filter((link) => link.count > 0);
  return {
    styles: links(getPublishedCategories(), "categories", (item) => getDesignsByCategory(item.slug)),
    occasions: links(getPublishedOccasions(), "occasions", (item) => getDesignsByOccasion(item.slug)),
    collections: links(getCollections(), "collections", (item) => item.designs),
  };
}

/** Links to every other published page of one kind, with their full design counts. */
export function otherListings(kind, exceptSlug) {
  const all = {
    categories: () => getPublishedCategories().map((item) => [item, getDesignsByCategory(item.slug).length]),
    occasions: () => getPublishedOccasions().map((item) => [item, getDesignsByOccasion(item.slug).length]),
    collections: () => getCollections().map((item) => [item, item.count]),
  }[kind]();
  return all
    .filter(([item]) => item.slug !== exceptSlug)
    .map(([item, count]) => ({ label: item.name, href: `/${kind}/${item.slug}`, count }));
}

/**
 * Explore's filters from data/explore.json, plus an option for every style
 * that has designs but isn't listed there, so adding a style is a change to
 * categories.json only. Listed options keep their ids, labels and order.
 */
const exploreConfig = (() => {
  const group = exploreData.filters.find((item) => item.id === "category");
  if (!group) return exploreData;
  const listed = new Set(group.options.map((option) => option.match.category).filter(Boolean));
  const added = getPublishedCategories()
    .filter((category) => !listed.has(category.slug))
    .map((category) => ({ id: category.slug, label: category.name, match: { category: category.slug } }));
  if (added.length === 0) return exploreData;
  // New styles go after the listed styles, before rules such as "Festival designs".
  const at = group.options.findLastIndex((option) => option.match.category !== undefined) + 1;
  const options = [...group.options.slice(0, at), ...added, ...group.options.slice(at)];
  return { ...exploreData, filters: exploreData.filters.map((item) => (item === group ? { ...item, options } : item)) };
})();

/* ---------- Homepage curation (data/home.json) ---------- */

/**
 * Resolves an image reference to something an <Image> can render.
 * `{ design: slug }` borrows that design's artwork; otherwise the file is used.
 */
function resolveImage(image) {
  if (image.design) {
    const design = getDesign(image.design);
    return { ...cardImage(design), placeholder: false };
  }
  return { width: 800, height: 800, placeholder: false, ...image };
}

/**
 * A style's picture: its own image if set, else its first design's artwork.
 * So a new style needs no image of its own (styles without designs have no
 * page and are never shown with one).
 */
export function categoryImage(category) {
  if (category.image) return resolveImage(category.image);
  const first = getDesignsByCategory(category.slug)[0];
  return first ? { ...cardImage(first), placeholder: false } : null;
}

export function getHomeContent() {
  const heroDesign = getDesign(homeData.hero.design);

  // Styles without designs (no page yet) and unpublished collections are
  // skipped, so every tile leads somewhere. They appear once they qualify.
  const browse = homeData.browse.flatMap((tile) => {
    if (tile.category && !isCategoryPublished(tile.category)) return [];
    if (tile.collection) {
      const collection = getCollection(tile.collection);
      if (!collection) return [];
      return {
        key: collection.slug,
        title: collection.name,
        summary: collection.description,
        href: `/collections/${collection.slug}`,
        image: tile.image ? resolveImage(tile.image) : { ...collection.designs[0].artwork, placeholder: false },
        count: collection.count,
      };
    }
    if (tile.category) {
      const category = getCategory(tile.category);
      return {
        key: category.slug,
        title: category.name,
        summary: category.summary,
        href: `/categories/${category.slug}`,
        image: categoryImage(category),
        count: getDesignsByCategory(category.slug).length,
      };
    }
    return { key: tile.href, ...tile, image: resolveImage(tile.image), count: null };
  });

  const featured = homeData.featured.map(getDesign);

  const occasionCollections = homeData.occasions.map((slug) => {
    const occasion = getOccasion(slug);
    const occasionDesigns = getDesignsByOccasion(slug);
    return {
      ...occasion,
      count: occasionDesigns.length,
      image: occasionDesigns[0]?.artwork ?? null,
    };
  });

  return {
    heroDesign,
    browse,
    featured,
    occasions: occasionCollections,
    beginner: { ...homeData.beginner, designs: getDesignsByDifficulty("beginner") },
  };
}

/* ---------- Client payloads ---------- */

/**
 * Smallest subset of a design that a card needs, with names resolved.
 * Safe to pass from Server to Client Components.
 */
export function toDesignSummary(design) {
  const { slug, title, category, difficulty, artwork, grid } = design;
  return {
    slug,
    title,
    difficulty,
    artwork: cardImage({ artwork, thumbnail: design.thumbnail }),
    dots: grid?.dots ?? null,
    gridSize: grid?.size ?? null,
    categoryName: getCategory(category)?.name ?? category,
  };
}

/* ---------- Explore ---------- */

const EXPLORE_LOOKUPS = { categories, occasions, families, difficulties: DIFFICULTY_LEVELS, motifs: MOTIFS, regions: REGIONS, shapes: SHAPES };

export function getExploreConfig() {
  return exploreConfig;
}

/** Every design, flattened for the Explore gallery (see lib/explore.js). */
/** Explore links for one design's difficulty and dot grid (null when none fits). */
export function getExploreLinks(design) {
  const lookups = EXPLORE_LOOKUPS;
  const record = toExploreRecord(design, lookups);
  return {
    difficulty: exploreHrefFor(record, "difficulty", exploreData),
    dots: exploreHrefFor(record, "dots", exploreData),
  };
}

export function getExploreRecords() {
  const lookups = EXPLORE_LOOKUPS;
  return designs.map((design) => toExploreRecord(design, lookups));
}
