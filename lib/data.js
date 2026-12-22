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
import { DIFFICULTY_LEVELS } from "@/constants/designs";
import { validateContent } from "@/lib/validate-data";

validateContent({
  families: familiesData,
  categories: categoriesData,
  occasions: occasionsData,
  designs: designsData,
  collections: collectionsData,
  home: homeData,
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

export function getCategoriesByFamily(familySlug) {
  return categories.filter((category) => category.family === familySlug);
}

export function getOccasions() {
  return occasions;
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

export function getDesignsByDifficulty(difficulty) {
  return designs.filter((design) => design.difficulty === difficulty);
}

/** Other designs to suggest on a design page: same category first. */
export function getRelatedDesigns(design, limit = 3) {
  const others = designs.filter((other) => other.slug !== design.slug);
  const sameCategory = others.filter((other) => other.category === design.category);
  const rest = others.filter((other) => other.category !== design.category);
  return [...sameCategory, ...rest].slice(0, limit);
}

export function getCollections() {
  return collectionsData.map((collection) => ({
    ...collection,
    designs: collection.designs.map(getDesign),
  }));
}

/* ---------- Homepage curation (data/home.json) ---------- */

/**
 * Resolves an image reference to something an <Image> can render.
 * `{ design: slug }` borrows that design's artwork; otherwise the file is used.
 */
export function resolveImage(image) {
  if (image.design) {
    const { artwork } = getDesign(image.design);
    return { ...artwork, placeholder: false };
  }
  return { width: 800, height: 800, placeholder: false, ...image };
}

export function getHomeContent() {
  const heroDesign = getDesign(homeData.hero.design);

  const browse = homeData.browse.map((tile) => {
    if (tile.category) {
      const category = getCategory(tile.category);
      return {
        key: category.slug,
        title: category.name,
        summary: category.summary,
        href: `/categories/${category.slug}`,
        image: resolveImage(category.image),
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
    artwork,
    dots: grid?.dots ?? null,
    categoryName: getCategory(category)?.name ?? category,
  };
}

/** Summary plus the words a visitor might search for. */
export function toSearchRecord(design) {
  const category = getCategory(design.category);
  const family = families.find((item) => item.slug === category?.family);
  const terms = [
    design.title,
    design.description,
    design.difficulty,
    design.grid?.layout,
    design.grid?.type,
    ...(design.tags ?? []),
    category?.name,
    ...(category?.aliases ?? []),
    family?.name,
    ...(family?.aliases ?? []),
    ...design.occasions.map((slug) => getOccasion(slug)?.name),
  ];
  return {
    ...toDesignSummary(design),
    text: terms.filter(Boolean).join(" ").toLowerCase(),
  };
}
