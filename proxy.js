import { NextResponse } from "next/server";
// Reads the JSON directly instead of going through lib/data.js (which
// validates and indexes everything); lib/catalogue.js and lib/pagination.js
// are pure.
import categories from "@/data/categories.json";
import collections from "@/data/collections.json";
import designs from "@/data/designs.json";
import guides from "@/data/guides.json";
import occasions from "@/data/occasions.json";
import { planPages } from "@/lib/catalogue";
import { parsePageSegment } from "@/lib/pagination";

const plan = planPages({ designs, categories, occasions, collections, guides });
const sizes = (pages) => new Map(pages.filter((page) => page.published).map((page) => [page.slug, page.designs.length]));
/** Published listing pages and how many designs each holds (for /page/N). */
const LISTINGS = {
  categories: sizes(plan.categories),
  occasions: sizes(plan.occasions),
  collections: sizes(plan.collections),
};
const DESIGNS = new Set(designs.map((design) => design.slug));
/** Occasions served by a collection (occasions.json "landing"): old URL → collection. */
const LANDINGS = new Map(
  plan.occasions
    .filter((page) => page.landing && LISTINGS.collections.has(page.landing.collection))
    .map((page) => [page.slug, `/collections/${page.landing.collection}`]),
);

/**
 * Real 404s for detail and listing URLs that don't exist: unknown slugs,
 * unpublished listings, and page numbers out of range. With Cache
 * Components, unknown dynamic params are rendered at request time and the
 * not-found page streams with a 200 status (plus noindex). Rewriting them to
 * a path no route matches makes Next.js serve its static not-found page with
 * a 404. Uses the same rules as the pages (lib/catalogue.js, lib/pagination.js).
 */
export function proxy(request) {
  // Submissions go by email; without an address the page has nothing to offer.
  if (request.nextUrl.pathname.replace(/\/$/, "") === "/submit") {
    return process.env.NEXT_PUBLIC_CONTACT_EMAIL ? NextResponse.next() : NextResponse.rewrite(new URL("/__not-found", request.url));
  }
  const [, section, slug, ...rest] = request.nextUrl.pathname.split("/").filter((part, index) => index === 0 || part !== "");
  if (section === "kolam") {
    if (rest.length === 0 && DESIGNS.has(slug)) return NextResponse.next();
  } else if (section === "occasions" && LANDINGS.has(slug)) {
    return NextResponse.redirect(new URL(LANDINGS.get(slug), request.url), 308);
  } else {
    const total = LISTINGS[section]?.get(slug);
    if (total !== undefined && parsePageSegment(rest.length > 0 ? rest : undefined, total) !== null) return NextResponse.next();
  }
  return NextResponse.rewrite(new URL("/__not-found", request.url));
}

export const config = {
  matcher: ["/submit", "/kolam/:slug", "/categories/:slug/:rest*", "/occasions/:slug/:rest*", "/collections/:slug/:rest*"],
};
