import {
  getCollections,
  getDesigns,
  getDesignsByCategory,
  getDesignsByOccasion,
  getPublishedCategories,
  getPublishedOccasions,
} from "@/lib/data";
import { absoluteUrl } from "@/lib/metadata";
import { SITE } from "@/constants/site";
import { pageCount, pagePath } from "@/lib/pagination";
import { designPath } from "@/lib/routes";

/**
 * Every indexable page, built from the JSON data. Listing pages exist only
 * when lib/catalogue.js publishes them, so the sitemap uses the same lists.
 * Design entries carry their artwork for Google Images.
 */
export default function sitemap() {
  const designs = getDesigns();
  const latest = (list) => list.map((design) => design.addedOn).sort().at(-1);
  const newest = latest(designs);
  const page = (path, lastModified = newest) => ({ url: absoluteUrl(path), lastModified });
  // Every page of a listing (/page/2…), so large listings are fully covered.
  const listing = (basePath, list) =>
    Array.from({ length: pageCount(list.length) }, (_, index) => page(pagePath(basePath, index + 1), latest(list)));

  return [
    page("/"),
    page("/designs"),
    page("/categories"),
    ...getPublishedCategories().flatMap((category) => listing(`/categories/${category.slug}`, getDesignsByCategory(category.slug))),
    page("/collections"),
    ...getCollections().flatMap((collection) => listing(`/collections/${collection.slug}`, collection.designs)),
    page("/occasions"),
    ...getPublishedOccasions().flatMap((occasion) => listing(`/occasions/${occasion.slug}`, getDesignsByOccasion(occasion.slug))),
    page("/about"),
    page("/privacy"),
    page("/terms"),
    ...(SITE.contactEmail ? [page("/submit")] : []),
    ...designs.map((design) => ({
      ...page(designPath(design.slug), design.addedOn),
      images: [absoluteUrl(design.artwork.src)],
    })),
  ];
}
