import { getCategories, getDesigns, getDesignsByCategory, getDesignsByOccasion, getOccasions } from "@/lib/data";
import { absoluteUrl } from "@/lib/metadata";
import { designPath } from "@/lib/routes";

/**
 * Every indexable page, built from the JSON data. Styles and occasions with
 * no designs yet are left out (those pages are noindex until they have
 * designs). Design entries list their artwork for image search.
 */
export default function sitemap() {
  const designs = getDesigns();
  const latest = (list) => list.map((design) => design.addedOn).sort().at(-1);
  const newest = latest(designs);
  const page = (path, lastModified = newest) => ({ url: absoluteUrl(path), lastModified });

  return [
    page("/"),
    page("/designs"),
    page("/categories"),
    ...getCategories()
      .map((category) => [category, getDesignsByCategory(category.slug)])
      .filter(([, list]) => list.length > 0)
      .map(([category, list]) => page(`/categories/${category.slug}`, latest(list))),
    page("/occasions"),
    ...getOccasions()
      .map((occasion) => [occasion, getDesignsByOccasion(occasion.slug)])
      .filter(([, list]) => list.length > 0)
      .map(([occasion, list]) => page(`/occasions/${occasion.slug}`, latest(list))),
    page("/about"),
    ...designs.map((design) => ({
      ...page(designPath(design.slug), design.addedOn),
      images: [absoluteUrl(design.artwork.src)],
    })),
  ];
}
