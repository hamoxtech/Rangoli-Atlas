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
import aboutData from "@/data/about.json";
import exploreData from "@/data/explore.json";
import guidesData from "@/data/guides.json";
import { DIFFICULTY_LEVELS, MOTIFS, REGIONS, SHAPES } from "@/constants/designs";
import { cardImage } from "@/lib/artwork";
import { emptyState, exploreHrefFor, serializeState, toExploreRecord } from "@/lib/explore";
import { rankRelated } from "@/lib/related";
import { planPages } from "@/lib/catalogue";
import { validateContent } from "@/lib/validate-data";
import { formatRoundedCount } from "@/lib/format";
import { SITE } from "@/constants/site";

validateContent({
  families: familiesData,
  categories: categoriesData,
  occasions: occasionsData,
  designs: designsData,
  collections: collectionsData,
  home: homeData,
  explore: exploreData,
  guides: guidesData,
  about: aboutData,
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

const pagePlan = planPages({ designs, categories, occasions, collections: collectionsData, guides: guidesData });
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

/**
 * Where links to an occasion go: its own page, or the collection that serves
 * as its page (occasions.json "landing"). Null while neither is published.
 */
export function occasionHref(slug) {
  if (isOccasionPublished(slug)) return `/occasions/${slug}`;
  const landing = getOccasion(slug)?.landing?.collection;
  return landing && getCollection(landing) ? `/collections/${landing}` : null;
}

/** Occasions that can be linked to (own page or landing collection), with href and count. */
export function getLinkedOccasions() {
  return occasions
    .map((occasion) => ({ ...occasion, href: occasionHref(occasion.slug), count: getDesignsByOccasion(occasion.slug).length }))
    .filter((occasion) => occasion.href && occasion.count > 0);
}

export function isOccasionPublished(slug) {
  return pagePlan.occasions.some((page) => page.slug === slug && page.published);
}

/** Family wording for page titles: "Kolam", "Rangoli" or "Rangoli and Kolam". */
export function familyWording(list) {
  const has = (slug) => list.some((design) => getCategory(design.category).family === slug);
  if (has("kolam") && has("rangoli")) return "Rangoli and Kolam";
  if (has("kolam")) return "Kolam";
  if (has("rangoli")) return "Rangoli";
  return families.find((family) => list.some((design) => getCategory(design.category).family === family.slug))?.name ?? "Rangoli and Kolam";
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

/* ---------- Day-by-day series (a collection with "series") ---------- */

/** "Day 07": two-digit numbers, as the series is laid out. */
export function formatSeriesDay(unit, day) {
  return `${unit} ${String(day).padStart(2, "0")}`;
}

/**
 * A series collection laid out by day: each chapter (a run of days with a
 * theme) and its designs, numbered by their position in collections.json.
 */
export function getSeriesChapters(collection) {
  const { series } = collection;
  // Days without a design yet stay in the layout as "coming soon".
  return series.chapters.map((chapter) => ({
    ...chapter,
    days: Array.from({ length: chapter.to - chapter.from + 1 }, (_, i) => {
      const day = chapter.from + i;
      return { day, design: collection.designs[day - 1] ?? null };
    }),
  }));
}

/**
 * Every series a design is part of, with its day and the designs either
 * side, so its page can link back and step through the series in order.
 */
export function getSeriesForDesign(designSlug) {
  return getCollections()
    .filter((collection) => collection.series)
    .flatMap((collection) => {
      const index = collection.designs.findIndex((design) => design.slug === designSlug);
      if (index < 0) return [];
      const at = (i) => (collection.designs[i] ? { day: i + 1, design: collection.designs[i] } : null);
      return {
        collection,
        day: index + 1,
        total: collection.series.length,
        prev: at(index - 1),
        next: at(index + 1),
      };
    });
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
    occasions: () => getLinkedOccasions().map((item) => [item, item.count, item.href]),
    collections: () => getCollections().map((item) => [item, item.count]),
  }[kind]();
  return all
    .filter(([item]) => item.slug !== exceptSlug)
    .map(([item, count, href]) => ({ label: item.name, href: href ?? `/${kind}/${item.slug}`, count }));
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

/* ---------- Footer ---------- */

/** Footer columns (constants/navigation.js) with only links to pages that exist. */
export function getFooterGroups(groups, site) {
  const resolve = (link) => {
    if (link.requires && !site[link.requires]) return null;
    if (link.category) {
      return isCategoryPublished(link.category)
        ? { href: `/categories/${link.category}`, label: link.label ?? getCategory(link.category).name }
        : null;
    }
    if (link.collection) {
      const collection = getCollection(link.collection);
      return collection ? { href: `/collections/${collection.slug}`, label: link.label ?? collection.name } : null;
    }
    if (link.occasion) {
      const href = occasionHref(link.occasion);
      return href ? { href, label: link.label ?? getOccasion(link.occasion).name } : null;
    }
    return { href: link.href, label: link.label };
  };
  return groups
    .map((group) => ({ title: group.title, links: group.links.map(resolve).filter(Boolean) }))
    .filter((group) => group.links.length > 0);
}

/* ---------- Collections that span styles ---------- */

/**
 * The parts of a collection (collections.json "subgroups"): occasions, styles
 * or smaller collections, each with how many of this collection's designs it
 * holds. A part with nothing published yet has no link and a count of 0, so
 * pages can say "not in the atlas yet" instead of linking to an empty page.
 */
export function getCollectionSubgroups(collection) {
  const inside = new Set(collection.designs.map((design) => design.slug));
  return (collection.subgroups ?? []).map((group) => {
    let label;
    let href = null;
    let designs = [];
    if (group.occasion) {
      const occasion = getOccasion(group.occasion);
      label = occasion?.name ?? group.occasion;
      if (occasionHref(group.occasion)) {
        href = occasionHref(group.occasion);
        designs = getDesignsByOccasion(group.occasion);
      }
    } else if (group.category) {
      label = getCategory(group.category)?.name ?? group.category;
      if (isCategoryPublished(group.category)) {
        href = `/categories/${group.category}`;
        designs = getDesignsByCategory(group.category);
      }
    } else {
      const page = getCollection(group.collection);
      label = page?.name ?? collectionsData.find((item) => item.slug === group.collection)?.name ?? group.collection;
      if (page) {
        href = `/collections/${page.slug}`;
        designs = page.designs;
      }
    }
    const count = designs.filter((design) => inside.has(design.slug)).length;
    return { label: group.label ?? label, href: count > 0 ? href : null, count };
  });
}

/** Published collections marked "featured": shown beside the styles on /categories. */
export function getFeaturedCollections() {
  return getCollections().filter((collection) => collection.featured);
}

/* ---------- Style pages ---------- */

/**
 * What a style page shows besides its gallery, all derived from the data so
 * the counts are always real:
 * - featured: the style's designs marked featured (at most 3);
 * - groups: collections that hold some but not all of the style's designs
 *   (ner and idukku pulli, mandalas, peacocks…), with how many they hold;
 * - refine: Explore links for this style by difficulty and by white or
 *   colour, each with its count, leaving out empty ones;
 * - related: the other styles, the same family first.
 */
export function getCategoryOverview(categorySlug) {
  const list = getDesignsByCategory(categorySlug);
  const category = getCategory(categorySlug);
  const categoryGroup = exploreConfig.filters.find((group) => group.id === "category");
  const option = categoryGroup?.options.find((item) => item.match.category === categorySlug);
  const href = (groupId, optionId) => {
    const state = emptyState(exploreConfig);
    if (option) state.filters.category = [option.id];
    state.filters[groupId] = [optionId];
    return `/designs?${serializeState(state, exploreConfig)}`;
  };
  const refineBy = (groupId, countOf) => {
    const group = exploreConfig.filters.find((item) => item.id === groupId);
    if (!group || !option) return [];
    return group.options
      .map((item) => ({ label: item.label, href: href(groupId, item.id), count: countOf(item) }))
      .filter((link) => link.count > 0);
  };
  const within = linksWithin(list);
  const related = otherListings("categories", categorySlug).sort((a, b) => {
    const family = (link) => (getCategory(link.href.split("/").pop())?.family === category?.family ? 0 : 1);
    return family(a) - family(b);
  });
  return {
    featured: list.filter((design) => design.featured).slice(0, 3),
    // Difficulty and palette already have their own links; hand-picked sets aren't kinds.
    groups: within.collections.filter((link) => {
      const match = getCollections().find((item) => link.href === `/collections/${item.slug}`)?.match;
      return link.count < list.length && match && !("difficulty" in match) && !("palette" in match);
    }),
    refine: {
      difficulty: refineBy("difficulty", (item) => list.filter((design) => design.difficulty === item.match.difficulty).length),
      palette: refineBy("palette", (item) => list.filter((design) => design.palette === item.match.palette).length).filter((link, _, all) => all.length > 1),
    },
    occasions: within.occasions,
    related,
  };
}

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

/** A series collection that is published with every day filled. */
function completeSeries(slug) {
  const collection = getCollection(slug);
  return collection?.series && collection.count === collection.series.length ? collection : null;
}

/**
 * "A collection for everyone": each item links only to a page that exists.
 * The count is the real number of designs, rounded down ("100+"); the
 * series item appears only while all its days are published; the
 * suggestions item links to the contact section only when an address is set.
 */
function homeIntro(intro) {
  if (!intro) return null;
  return { title: intro.title, items: resolveFeatureItems(intro.items) };
}

/** Feature items (home "intro", About "features"): real counts, links only to pages that exist. */
function resolveFeatureItems(list) {
  const count = formatRoundedCount(designs.length);
  return list.flatMap((item) => {
    if (item.series && !completeSeries(item.series)) return [];
    let href = item.href ?? null;
    if (item.collection) href = getCollection(item.collection) ? `/collections/${item.collection}` : null;
    if (item.series) href = `/collections/${item.series}`;
    if (item.contact) href = SITE.contactEmail ? "/about#contact" : null;
    return { icon: item.icon, title: item.title.replace("{count}", count), text: item.text.replace("{count}", count), href };
  });
}

/** About page copy (data/about.json) with its artwork and resolved links. */
export function getAboutContent() {
  return {
    ...aboutData,
    artwork: aboutData.artwork.map(getDesign).filter(Boolean),
    features: { title: aboutData.features.title, items: resolveFeatureItems(aboutData.features.items) },
  };
}

export function getHomeContent() {
  const heroDesign = getDesign(homeData.hero.design);
  const seasonalSeries = homeData.seasonal ? completeSeries(homeData.seasonal.collection) : null;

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
      href: occasionHref(slug),
      count: occasionDesigns.length,
      image: occasionDesigns[0]?.artwork ?? null,
    };
  });

  return {
    heroDesign,
    // Mentions the 30-day series only while all 30 days are published.
    heroDescription: seasonalSeries ? homeData.hero.description : homeData.hero.descriptionWithoutSeries,
    intro: homeIntro(homeData.intro),
    browse,
    featured,
    occasions: occasionCollections,
    // Hand-picked in home.json (validated as beginner kolams), not every
    // beginner design: the section is an introduction, the collection is the list.
    beginner: { ...homeData.beginner, designs: homeData.beginner.designs.map(getDesign) },
    // Only when the series collection is published.
    seasonal: homeData.seasonal && getCollection(homeData.seasonal.collection)
      ? { ...homeData.seasonal, collection: getCollection(homeData.seasonal.collection) }
      : null,
    guide: homeData.guide ? { design: getDesign(homeData.guide), guide: getDesignGuide(homeData.guide) } : null,
    // Newest first; designs added the same day keep their catalogue order.
    recent: [...designs].sort((a, b) => b.addedOn.localeCompare(a.addedOn)).slice(0, 12),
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
    hasGuide: Boolean(guidesData[slug]),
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

/**
 * What search can suggest besides designs: every published style,
 * collection and occasion, with its page and real design count, plus the
 * "start with" picks (data/explore.json) shown before anything is typed.
 */
export function getSearchTopics() {
  const topics = [
    ...getPublishedCategories().map((category) => ({
      id: `category:${category.slug}`,
      kind: "Style",
      label: category.name,
      aliases: category.aliases ?? [],
      href: `/categories/${category.slug}`,
      count: getDesignsByCategory(category.slug).length,
    })),
    ...getCollections().map((collection) => ({
      id: `collection:${collection.slug}`,
      kind: "Collection",
      label: collection.name,
      aliases: collection.title !== collection.name ? [collection.title] : [],
      href: `/collections/${collection.slug}`,
      count: collection.count,
    })),
    ...getPublishedOccasions().map((occasion) => ({
      id: `occasion:${occasion.slug}`,
      kind: "Occasion",
      label: occasion.name,
      aliases: [],
      href: `/occasions/${occasion.slug}`,
      count: getDesignsByOccasion(occasion.slug).length,
    })),
  ];
  const ids = new Set(topics.map((topic) => topic.id));
  const popular = (exploreConfig.startWith ?? [])
    .map((ref) => Object.entries(ref).map(([key, slug]) => `${key}:${slug}`)[0])
    .filter((id) => ids.has(id));
  return { topics, popular };
}

export function getExploreRecords() {
  const lookups = EXPLORE_LOOKUPS;
  return designs.map((design) => toExploreRecord(design, lookups));
}
