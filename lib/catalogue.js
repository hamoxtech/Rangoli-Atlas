/**
 * Decides which listing pages exist. Pure (no imports), so the data layer,
 * the sitemap, the 404 proxy and the tests all use the same rules:
 *
 * - A style (category) or occasion page exists only when it has designs.
 * - A collection page (data/collections.json) exists only when it has at
 *   least MIN_COLLECTION_DESIGNS designs AND its designs are not exactly the
 *   same set as a page that already exists. A "Geometric designs" page that
 *   repeats the Sikku Kolam page word for word would be duplicate content.
 *
 * Pages that don't meet the rules are not generated (404) and not linked.
 */
export const MIN_COLLECTION_DESIGNS = 3;
/** grid.type → dot arrangement (kept here, pure, to match constants/designs.js DOT_ARRANGEMENTS). */
export const ARRANGEMENT_OF = { square: "ner-pulli", diamond: "ner-pulli", staggered: "idukku-pulli" };

/** Does a design match a collection rule (one key, see data/README.md)? */
export function matchesRule(design, match, occasionKinds, guideSlugs = new Set()) {
  if (match.difficulty !== undefined) return design.difficulty === match.difficulty;
  if (match.category !== undefined) return design.category === match.category;
  if (match.palette !== undefined) return design.palette === match.palette;
  if (match.motif !== undefined) return (design.motifs ?? []).includes(match.motif);
  if (match.region !== undefined) return (design.regions ?? []).includes(match.region);
  if (match.tag !== undefined) return (design.tags ?? []).includes(match.tag);
  // Has a documented step-by-step guide (data/guides.json).
  if (match.guide !== undefined) return guideSlugs.has(design.slug) === match.guide;
  // Dot arrangement, from grid.type: square and diamond grids are ner pulli, staggered grids idukku pulli.
  if (match.arrangement !== undefined) return ARRANGEMENT_OF[design.grid?.type] === match.arrangement;
  if (match.occasionKind !== undefined) {
    return design.occasions.some((slug) => occasionKinds.get(slug) === match.occasionKind);
  }
  return false;
}

const setKey = (list) => list.map((design) => design.slug).sort().join(" ");

/**
 * @param {object} data { designs (in display order), categories, occasions, collections, guides? }
 * @returns {{ categories, occasions, collections }} each a list of
 *   { slug, item, designs, published, reason }
 */
export function planPages({ designs, categories, occasions, collections, guides = {} }) {
  const occasionKinds = new Map(occasions.map((occasion) => [occasion.slug, occasion.kind]));
  const guideSlugs = new Set(Object.keys(guides));
  const plan = (item, list) => ({
    slug: item.slug,
    item,
    designs: list,
    published: list.length > 0,
    reason: list.length > 0 ? null : "no designs yet",
  });

  const categoryPages = categories.map((category) =>
    plan(category, designs.filter((design) => design.category === category.slug)),
  );
  // An occasion whose "landing" names a collection (e.g. Margazhi → 30 Days
  // of Margazhi) is served by that collection instead of a second, competing
  // page; its URL redirects there (proxy.js).
  const occasionPages = occasions.map((occasion) => {
    const page = plan(occasion, designs.filter((design) => design.occasions.includes(occasion.slug)));
    return occasion.landing?.collection
      ? { ...page, published: false, reason: `served by the "${occasion.landing.collection}" collection`, landing: occasion.landing }
      : page;
  });

  const taken = new Map();
  for (const page of [...categoryPages, ...occasionPages]) {
    if (page.published) taken.set(setKey(page.designs), page.item.name);
  }

  const collectionPages = collections.map((collection) => {
    const list = collection.designs
      ? collection.designs.map((slug) => designs.find((design) => design.slug === slug)).filter(Boolean)
      : designs.filter((design) => matchesRule(design, collection.match, occasionKinds, guideSlugs));
    const key = setKey(list);
    let reason = null;
    if (list.length < MIN_COLLECTION_DESIGNS) {
      reason = `${list.length} of ${MIN_COLLECTION_DESIGNS} designs needed`;
    } else if (taken.has(key)) {
      reason = `same designs as the "${taken.get(key)}" page`;
    }
    if (!reason) taken.set(key, collection.name);
    return { slug: collection.slug, item: collection, designs: list, published: !reason, reason };
  });

  return { categories: categoryPages, occasions: occasionPages, collections: collectionPages };
}

/** Published slugs per page type, e.g. for routing and the sitemap. */
export function publishedSlugs(plan) {
  const pick = (pages) => new Set(pages.filter((page) => page.published).map((page) => page.slug));
  return { categories: pick(plan.categories), occasions: pick(plan.occasions), collections: pick(plan.collections) };
}
