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
  const description = meta(html, "description");
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
  check(at("title"), Boolean(title));
  check(at("description length"), description && description.length >= 50 && description.length <= 160, `${description?.length}`);
  check(at("canonical is itself"), pathOf(canonical) === path, canonical);
  check(at("og:url = canonical"), pathOf(meta(html, "og:url")) === path);
  check(at("og:title"), Boolean(meta(html, "og:title")));
  check(at("og:description = description"), meta(html, "og:description") === description);
  check(at("twitter:card"), meta(html, "twitter:card") === "summary_large_image");
  check(at("indexable"), !/<meta name="robots" content="[^"]*noindex/.test(html));
  check(at("one h1"), (html.match(/<h1[\s>]/g) ?? []).length === 1);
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
    check(at("artwork with its alt text"), html.includes(`alt="${design.artwork.alt.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`));
    check(at("description in HTML"), html.includes(design.description.slice(0, 40).replace(/&/g, "&amp;").replace(/'/g, "&#x27;")));
    check(at("link to its category"), html.includes(`href="/categories/${design.category}"`));
    check(at("related design links"), (html.match(/href="\/kolam\/[^"]+"/g) ?? []).filter((h) => !h.includes(`/${slug}"`)).length >= 4);
    if (guides[slug]) check(at("guide steps in HTML"), guides[slug].steps.every((s) => html.includes(s.image.src)));
  }
  if (path === "/designs") {
    check("/designs lists designs in static HTML", (html.match(/href="\/kolam\//g) ?? []).length >= 12);
  }
}

// Pages that must stay out of search and out of the sitemap.
const categories = load("categories");
const occasions = load("occasions");
const empty = [
  ...categories.filter((c) => !designs.some((d) => d.category === c.slug)).map((c) => `/categories/${c.slug}`),
  ...occasions.filter((o) => !designs.some((d) => d.occasions.includes(o.slug))).map((o) => `/occasions/${o.slug}`),
];
for (const path of [...empty, "/favourites", "/offline"]) {
  const page = await get(path);
  check(`${path} is noindex`, /<meta name="robots" content="noindex, ?follow"/.test(page.body));
  check(`${path} not in sitemap`, !urls.includes(path));
  check(`${path} has a canonical`, pathOf(attr(page.body, /<link rel="canonical" href="([^"]+)"/)) === path);
}

const missing = await get("/kolam/not-a-design");
check("unknown design is a real 404", missing.status === 404, String(missing.status));

console.log(`Checked ${urls.length} sitemap pages and ${empty.length + 2} noindex pages.`);
console.log(failures.length ? `\n✖ ${failures.join("\n✖ ")}\n` : "");
console.log(`${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
