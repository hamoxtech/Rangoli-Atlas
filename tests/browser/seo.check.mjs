/**
 * SEO check against a running production server: fetches robots.txt, the
 * sitemap and every page in it, plus the pages that must stay out of search,
 * and checks the server-rendered HTML (what crawlers see before any
 * JavaScript runs). No browser or packages needed.
 *
 *   npm run build && npm run start      # http://localhost:3000
 *   npm run test:seo                    # APP_URL=… to use another address
 */
import { readFileSync } from "node:fs";

const BASE = process.env.APP_URL ?? "http://localhost:3000";
const load = (name) => JSON.parse(readFileSync(new URL(`../../data/${name}.json`, import.meta.url), "utf8"));
const designs = load("designs");
const guides = load("guides");
const collections = load("collections");
const occasionsData = load("occasions");
const { planPages } = await import(new URL("../../lib/catalogue.js", import.meta.url));
const plan = planPages({ designs, categories: load("categories"), occasions: load("occasions"), collections: load("collections"), guides: load("guides") });
const internalLinks = new Map(); // href -> first page linking to it

let passed = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) passed++;
  else failures.push(`${name}${detail ? `: ${detail}` : ""}`);
}

const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const attr = (html, re) => {
  const m = html.match(re);
  return m ? decode(m[1]) : null;
};
const meta = (html, key) =>
  attr(html, new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));
const pathOf = (url) => (url ? new URL(url, BASE).pathname : null);

async function get(path) {
  const response = await fetch(new URL(path, BASE), { redirect: "manual" });
  return { status: response.status, type: response.headers.get("content-type"), body: await response.text() };
}

// robots.txt and sitemap
const robots = await get("/robots.txt");
check("robots.txt", robots.status === 200 && /Sitemap: .*\/sitemap\.xml/.test(robots.body), robots.body);
const sitemap = await get("/sitemap.xml");
const urls = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => pathOf(m[1]));
const imageCount = (sitemap.body.match(/<image:loc>/g) ?? []).length;
check("sitemap lists every design", designs.every((d) => urls.includes(`/kolam/${d.slug}`)));
check("sitemap has an image for every design", imageCount === designs.length, `${imageCount}`);

const titles = new Map();
const descriptions = new Map();

for (const path of urls) {
  const page = await get(path);
  const at = (what) => `${path} ${what}`;
  check(at("200"), page.status === 200, String(page.status));
  const html = page.body;
  const title = attr(html, /<title>([^<]*)<\/title>/);
  const entities = [];
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    if (node["@type"]) entities.push(node);
    Object.values(node).forEach(walk);
  };
  for (const m of html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)) {
    try { walk(JSON.parse(m[1])); } catch { /* reported below */ }
  }
  const ofType = (type) => entities.filter((n) => n["@type"] === type);
  check(at("no ratings, reviews or prices in structured data"), !entities.some((n) => ["aggregateRating", "review", "offers", "price"].some((key) => key in n)));
  const description = meta(html, "description");
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
  check(at("title"), Boolean(title));
  check(at("title names the site once"), path === "/" ? title.startsWith("Rangoli Atlas – ") : title.endsWith(" | Rangoli Atlas") && title.indexOf("Rangoli Atlas") === title.length - 13, title);
  check(at("description length"), description && description.length >= 50 && description.length <= 160, `${description?.length}`);
  check(at("canonical is itself"), pathOf(canonical) === path, canonical);
  check(at("og:url = canonical"), pathOf(meta(html, "og:url")) === path);
  check(at("og:title"), Boolean(meta(html, "og:title")));
  check(at("og:description = description"), meta(html, "og:description") === description);
  check(at("twitter:card"), meta(html, "twitter:card") === "summary_large_image");
  check(at("indexable"), !/<meta name="robots" content="[^"]*noindex/.test(html));
  check(at("one h1"), (html.match(/<h1[\s>]/g) ?? []).length === 1);
  check(at("one main landmark"), (html.match(/<main[\s>]/g) ?? []).length === 1);
  // Heading levels never skip (h2 → h4) and the first heading in main is the h1.
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  const levels = [...main.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  const skip = levels.findIndex((level, i) => i > 0 && level > levels[i - 1] + 1);
  check(at("heading order"), levels[0] === 1 && skip === -1, `levels ${levels.join(",")}`);
  for (const m of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    if (!internalLinks.has(m[1])) internalLinks.set(m[1], path);
  }
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  // Empty alt is allowed only on images explicitly marked decorative.
  const noAlt = imgs.filter((img) => !/\balt="[^"]+"/.test(img) && !/\bdata-decorative=""/.test(img));
  check(at("every image has alt text"), noAlt.length === 0, noAlt[0]);
  const unsized = imgs.filter((img) => !/\bwidth="\d+"/.test(img) || !/\bheight="\d+"/.test(img));
  check(at("every image has width and height (no layout shift)"), unsized.length === 0, unsized[0]);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)) {
    try {
      JSON.parse(m[1]);
      passed++;
    } catch {
      failures.push(at("JSON-LD parses"));
    }
  }

  const ogImage = meta(html, "og:image");
  const image = ogImage ? await fetch(new URL(pathOf(ogImage), BASE)) : null;
  check(at("og:image is a PNG that loads"), image?.ok && image.headers.get("content-type") === "image/png", ogImage);
  check(at("og:image size"), meta(html, "og:image:width") === "1200" && meta(html, "og:image:height") === "630");

  if (titles.has(title)) failures.push(`${path} duplicate title of ${titles.get(title)}: ${title}`);
  else titles.set(title, path);
  if (descriptions.has(description)) failures.push(`${path} duplicate description of ${descriptions.get(description)}`);
  else descriptions.set(description, path);

  // Design pages: everything important is in the static HTML.
  const slug = path.startsWith("/kolam/") && path.split("/")[2];
  if (slug) {
    const design = designs.find((d) => d.slug === slug);
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].flatMap(
      (m) => JSON.parse(m[1])["@graph"] ?? [],
    );
    check(at("BreadcrumbList + ImageObject"), ld.some((n) => n["@type"] === "BreadcrumbList") && ld.some((n) => n["@type"] === "ImageObject"));
    const imageObject = ld.find((n) => n["@type"] === "ImageObject");
    // Google image metadata: contentUrl plus creator / creditText / licence.
    check(at("ImageObject has real image metadata"), Boolean(
      imageObject && pathOf(imageObject.contentUrl) === design.artwork.src && imageObject.creator?.name === design.credit.author &&
      imageObject.creditText && imageObject.name === design.title && !("aggregateRating" in imageObject) && !("review" in imageObject),
    ));
    check(at("artwork with its alt text"), html.includes(`alt="${design.artwork.alt.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`));
    check(at("description in HTML"), html.includes(design.description.slice(0, 40).replace(/&/g, "&amp;").replace(/'/g, "&#x27;")));
    check(at("link to its category"), html.includes(`href="/categories/${design.category}"`));
    check(at("related design links"), (html.match(/href="\/kolam\/[^"]+"/g) ?? []).filter((h) => !h.includes(`/${slug}"`)).length >= 4);
    if (guides[slug]) check(at("guide steps in HTML"), guides[slug].steps.every((s) => html.includes(s.image.src)));
  }
  // Home: the site and its publisher, linked by id.
  if (path === "/") {
    const [site] = ofType("WebSite");
    const [org] = ofType("Organization");
    check(at("WebSite + Organization"), Boolean(site && org && site.publisher?.["@id"] === org["@id"] && org.logo?.url));
  }
  // Hubs and listings: a CollectionPage for this URL with its breadcrumb trail.
  if (/^\/(categories|occasions|collections)(\/|$)/.test(path)) {
    const [collectionPage] = ofType("CollectionPage");
    check(at("CollectionPage for this URL"), collectionPage && pathOf(collectionPage.url) === path && collectionPage.description === description && collectionPage.breadcrumb?.["@type"] === "BreadcrumbList");
  }
  // Margazhi and other series: each day's page says which day it is and links back.
  const series = slug && collections.find((c) => c.series && c.designs.includes(slug));
  if (series) {
    const day = series.designs.indexOf(slug) + 1;
    check(at("series day in description"), description.startsWith(`${series.series.unit} ${day} of ${series.name}.`), description);
    check(at("links back to its series"), html.includes(`href="/collections/${series.slug}"`));
  }
  // Listing pages: ItemList matches the designs linked on the page.
  if (/^\/(categories|occasions|collections)\/[^/]+$/.test(path)) {
    const list = ofType("ItemList")[0];
    const linked = new Set([...html.matchAll(/href="\/kolam\/([^"]+)"/g)].map((m) => m[1]));
    check(at("ItemList lists the designs on the page"), list && list.itemListElement.length > 0 && list.itemListElement.every((item) => linked.has(pathOf(item.url).split("/")[2])));
    check(at("intro text"), (html.match(/<header[\s\S]*?<\/header>/g) ?? []).some((h) => /<p[^>]*>[^<]{40,}/.test(h)));
  }
  if (path === "/designs") {
    check("/designs lists designs in static HTML", (html.match(/href="\/kolam\//g) ?? []).length >= 12);
  }
}

// Crawl: every internal link on every page leads to a live page.
const dead = [];
for (const [href, from] of internalLinks) {
  if (href.startsWith("/_next/") || href.startsWith("/artwork/") || href.startsWith("/og/")) continue;
  const response = await fetch(new URL(href, BASE), { redirect: "manual" });
  if (response.status !== 200) dead.push(`${href} (${response.status}, linked from ${from})`);
}
check(`all ${internalLinks.size} internal links resolve`, dead.length === 0, dead.join("; "));

// Unpublished listing pages (no designs, or duplicates) are real 404s and never linked or listed.
const unpublished = [
  ...plan.categories.filter((p) => !p.published).map((p) => `/categories/${p.slug}`),
  ...plan.occasions.filter((p) => !p.published && !p.landing).map((p) => `/occasions/${p.slug}`),
  ...plan.collections.filter((p) => !p.published).map((p) => `/collections/${p.slug}`),
];
for (const path of unpublished) {
  check(`${path} is a real 404`, (await get(path)).status === 404);
  check(`${path} not linked`, !internalLinks.has(path), internalLinks.get(path));
  check(`${path} not in sitemap`, !urls.includes(path));
}
// Occasions served by a collection (Margazhi → 30 Days of Margazhi): one page, not two.
for (const page of plan.occasions.filter((p) => p.landing)) {
  const path = `/occasions/${page.slug}`;
  const response = await fetch(new URL(path, BASE), { redirect: "manual" });
  const target = `/collections/${page.landing.collection}`;
  check(`${path} redirects permanently to ${target}`, response.status === 308 && pathOf(response.headers.get("location")) === target, `${response.status} ${response.headers.get("location")}`);
  check(`${path} not linked`, !internalLinks.has(path), internalLinks.get(path));
  check(`${path} not in sitemap`, !urls.includes(path));
  check(`${target} is in the sitemap`, urls.includes(target));
}
for (const path of ["/favourites", "/offline"]) {
  const page = await get(path);
  check(`${path} is noindex`, /<meta name="robots" content="noindex, ?follow"/.test(page.body));
  check(`${path} not in sitemap`, !urls.includes(path));
}
// Pagination: /page/1 would duplicate the listing URL; pages past the end don't exist.
const firstStyle = plan.categories.find((p) => p.published).slug;
for (const path of [`/categories/${firstStyle}/page/1`, `/categories/${firstStyle}/page/999`, `/categories/${firstStyle}/page/x`, `/categories/${firstStyle}/extra`]) {
  check(`${path} is a real 404`, (await get(path)).status === 404);
}

// The search index used by Explore and Saved designs: every design, and not a page.
const index = await get("/search-index.json");
const records = JSON.parse(index.body).records;
check("search index lists every design once", records.length === designs.length && new Set(records.map((r) => r.slug)).size === designs.length);
check("search index is not in the sitemap", !urls.includes("/search-index.json"));
check("search index is not preloaded by pages that don't use it", !(await get("/")).body.includes("search-index.json"));

for (const path of ["/kolam/not-a-design", "/categories/not-a-style", "/occasions/not-an-occasion", "/collections/not-a-collection", "/no-such-page"]) {
  check(`${path} is a real 404`, (await get(path)).status === 404);
}
const empty = unpublished;

const missing = await get("/kolam/not-a-design");
check("unknown design is a real 404", missing.status === 404, String(missing.status));

console.log(`Checked ${urls.length} sitemap pages, ${internalLinks.size} internal links, ${empty.length} unpublished pages and 2 noindex pages.`);
console.log(failures.length ? `\n✖ ${failures.join("\n✖ ")}\n` : "");
console.log(`${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
