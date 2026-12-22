import { SITE } from "@/constants/site";
import { getCategories, getDesigns, getOccasions } from "@/lib/data";
import { designPath } from "@/lib/routes";

const absolute = (path) => new URL(path, SITE.url).toString();

/** Every public page, built from the JSON data. Design entries list their artwork for image search. */
export default function sitemap() {
  const designs = getDesigns();
  const latest = designs.map((design) => design.addedOn).sort().at(-1);
  const page = (path, lastModified = latest) => ({ url: absolute(path), lastModified });

  return [
    page("/"),
    page("/designs"),
    page("/categories"),
    ...getCategories().map((category) => page(`/categories/${category.slug}`)),
    page("/occasions"),
    ...getOccasions().map((occasion) => page(`/occasions/${occasion.slug}`)),
    page("/about"),
    ...designs.map((design) => ({
      ...page(designPath(design.slug), design.addedOn),
      images: [absolute(design.artwork.src)],
    })),
  ];
}
