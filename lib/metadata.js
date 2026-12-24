/**
 * One place that builds page metadata, so every page gets its own title,
 * description, canonical URL, Open Graph and Twitter/X tags. In Next.js a
 * page's `openGraph` replaces the layout's entirely, so pages that skipped
 * it used to inherit the site-wide title and description: duplicates.
 */
import { SITE } from "@/constants/site";
import { designPath, designShareImagePath } from "@/lib/routes";

/** 1200×630 site card, used when a page has no image of its own. */
export const SITE_TITLE = `${SITE.name} – ${SITE.descriptor}`;

export const DEFAULT_SHARE_IMAGE = {
  url: "/og/site.png",
  width: 1200,
  height: 630,
  alt: "Rangoli Atlas: three Kolam designs on an ivory page, with the tagline Discover. Create. Celebrate.",
  type: "image/png",
};

export function absoluteUrl(path) {
  return new URL(path, SITE.url).toString();
}

/**
 * @param {object} page
 * @param {string} [page.title]   Page title (the layout adds " | Rangoli Atlas"). Omit on the home page.
 * @param {string} page.description
 * @param {string} page.path      Canonical path, without query string.
 * @param {object} [page.image]   { url, width, height, alt, type } link-preview image.
 * @param {boolean} [page.index]  false = keep out of search results (links still followed).
 * @param {string} [page.type]    Open Graph type: "website" or "article".
 */
export function pageMetadata({ title, description, path, image = DEFAULT_SHARE_IMAGE, index = true, type = "website" }) {
  const socialTitle = title ?? SITE_TITLE;
  const images = [image];
  return {
    ...(title && { title }),
    description,
    alternates: { canonical: path },
    ...(!index && { robots: { index: false, follow: true } }),
    openGraph: {
      type,
      siteName: SITE.name,
      locale: SITE.locale,
      url: path,
      title: socialTitle,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title: socialTitle, description, images },
  };
}

/** Link-preview image for a design (pre-rendered PNG, see scripts/generate-share-images.mjs). */
export function designShareImage(design) {
  return {
    url: designShareImagePath(design.slug),
    width: 1200,
    height: 630,
    alt: design.artwork.alt,
    type: "image/png",
  };
}

/* ---------- Structured data (JSON-LD) ---------- */

/** Stable ids, so pages can refer to the site and its publisher without repeating them. */
export const ORGANIZATION_ID = () => `${absoluteUrl("/")}#organization`;
export const WEBSITE_ID = () => `${absoluteUrl("/")}#website`;

/** The publisher: name, address and logo only. No ratings, people or claims. */
export function organizationJsonLd() {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID(),
    name: SITE.name,
    url: absoluteUrl("/"),
    logo: { "@type": "ImageObject", url: absoluteUrl("/icons/icon-512.png"), width: 512, height: 512 },
    description: SITE.description,
  };
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID(),
    name: SITE.name,
    url: absoluteUrl("/"),
    description: SITE.description,
    inLanguage: SITE.language,
    publisher: { "@id": ORGANIZATION_ID() },
  };
}

/** Creator of a design: the site's own Organization when it made the artwork. */
export function creatorJsonLd(author) {
  return author === SITE.name ? { "@type": "Organization", "@id": ORGANIZATION_ID(), name: author } : { "@type": "Person", name: author };
}

/**
 * A listing page: CollectionPage, with its breadcrumb trail and the designs
 * shown as an ItemList (only those on this page, by URL). Matches the
 * visible page: same title, description and items.
 */
export function collectionPageJsonLd({ path, name, description, crumbs, items, start = 0 }) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": absoluteUrl(path),
    url: absoluteUrl(path),
    name,
    description,
    inLanguage: SITE.language,
    isPartOf: { "@id": WEBSITE_ID() },
    breadcrumb: breadcrumbJsonLd(crumbs),
    ...(items?.length > 0 && { mainEntity: itemListJsonLd(name, items, designPath, start) }),
  };
}

/** BreadcrumbList structured data from [{ label, href }]. */
export function breadcrumbJsonLd(crumbs) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      item: absoluteUrl(crumb.href),
    })),
  };
}

/**
 * ItemList structured data for a listing page: the designs actually shown,
 * in order, by URL. Nothing beyond what is on the page. `start` is the
 * offset of the first design on later pages of a listing.
 */
export function itemListJsonLd(name, designs, pathFor, start = 0) {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: designs.length,
    itemListElement: designs.map((design, index) => ({
      "@type": "ListItem",
      position: start + index + 1,
      url: absoluteUrl(pathFor(design.slug)),
      name: design.title,
    })),
  };
}

/** "Browse 5 free designs." appended to a listing page's own description. */
export function withCount(description, count, noun = "designs", max = 160) {
  const name = (words) => (count === 1 ? words.replace(/s$/, "") : words);
  return firstThatFits([
    `${description} Browse ${count} free ${name(noun)} to download and draw.`,
    `${description} ${count} free ${name("designs")} to download and draw.`,
    `${description} ${count} free ${name("designs")}.`,
  ], max);
}

/** The first text that fits a search result (160 characters), else the shortest. */
export function firstThatFits(candidates, max = 160) {
  return candidates.find((text) => text.length <= max) ?? candidates.reduce((a, b) => (b.length < a.length ? b : a));
}
