# SEO guide

How Rangoli Atlas is set up for search, how to keep it that way as the
library grows, and the manual steps that only the site owner can do.
Technical details of the code are in the README's **SEO** section.

Nothing here guarantees indexing or rankings. It makes the site easy to
crawl, understand and trust; Google decides the rest.

## 1. One page per search intent

Each group of searches has one landing page. Other pages link to it
instead of competing with it. The keyword lists are research topics, not
measured search volumes.

| Searches (examples) | Landing page |
| --- | --- |
| kolam designs, rangoli designs, simple kolam | `/` (home) |
| search and filter by dots, style, colour | `/designs` (Explore) |
| pulli kolam, kolam with dots, 3×3 / 5×5 / 7×7 / 9 dots kolam | `/categories/pulli-kolam` |
| sikku kolam, chikku kolam, knot kolam | `/categories/sikku-kolam` |
| freehand rangoli | `/categories/freehand-rangoli` |
| colour rangoli, colourful rangoli | `/categories/colour-rangoli` |
| onam pookalam, flower pookalam | `/categories/pookalam` (and `/occasions/onam`) |
| urli, toran, kalash decorations | `/categories/flower-decoration` |
| flower rangoli, floral designs | `/collections/floral` |
| geometric rangoli | `/collections/geometric` |
| mandala rangoli | `/collections/mandala` |
| peacock rangoli | `/collections/peacock` |
| easy rangoli, beginner kolam | `/collections/beginner` |
| how to draw kolam, kolam step by step | `/collections/step-by-step` |
| margazhi kolam, 30 days of margazhi, daily margazhi kolam | `/collections/30-days-of-margazhi-kolam` |
| pongal rangoli, pongal pot kolam, sugarcane rangoli | `/occasions/pongal` |
| mattu pongal kolam, cow and calf rangoli | `/occasions/mattu-pongal` |
| diwali rangoli, deepavali kolam | `/occasions/diwali` |
| wedding rangoli, marriage kolam, welcome rangoli | `/occasions/wedding` (and `/collections/wedding-entrance` for entrances) |
| daily kolam, daily entrance kolam | `/occasions/everyday` |
| a specific design | `/kolam/<slug>` |

### URLs

The URLs above are the site's permanent addresses. Some differ from
suggested alternatives (`/explore`, `/category/…`, `/submit-design`); they
were kept because they already work everywhere (links, sitemap, tests,
service worker), and renaming gives no search benefit. If a URL ever has
to change, add a permanent (308) redirect in `proxy.js`, as below.

**One topic, one page.** Margazhi used to have two pages: the occasion
page `/occasions/margazhi` (8 designs) and the 30-day collection. All 8
were also in the collection, so the occasion page was a thinner copy
competing for the same searches. `data/occasions.json` now gives
Margazhi `"landing": { "collection": "30-days-of-margazhi-kolam" }`.
That means:

- no `/occasions/margazhi` page, and its URL redirects (308) to the
  collection;
- every link to the Margazhi occasion (design pages, the Occasions page,
  footer) goes to the collection;
- validation fails if a design is tagged `margazhi` but is missing from
  the collection.

Use the same field for future seasonal collections, for example a Pongal
collection that should replace the Pongal occasion page.

### Pages that are not created

`lib/catalogue.js` decides which listing pages exist: a style or occasion
needs at least one design, a collection at least three, and a collection
must not repeat another page's exact designs. Pages that don't qualify are
not built, linked or listed in the sitemap, and return a real 404. Ganesha,
Freehand Kolam and regional traditions beyond Tamil Nadu and Kerala have no
page for this reason; they appear by themselves once designs exist.

## 2. Writing titles and descriptions

Every page has a unique title, description, canonical URL and Open Graph
and X card, built by `pageMetadata()` in `lib/metadata.js`. The layout adds
` | Rangoli Atlas` to every title except the home page.

- **Design pages** are generated from the record: `"<Title>: <Style>
  design"`, and a description that leads with style, grid and level, then
  the design's own description. Designs in a day-by-day series start with
  their day: "Day 8 of 30 Days of Margazhi. …".
- **Styles, occasions and collections** get a generated title and
  description. To write your own, add an `seo` block:

  ```json
  "seo": {
    "title": "Pongal Rangoli Designs – Traditional & Colourful Ideas",
    "description": "Explore Pongal Rangoli designs featuring traditional pots, sugarcane, cows and harvest themes."
  }
  ```

  Validation requires titles of 70 characters or fewer, without the site
  name, and descriptions of 160 or fewer. Only page 1 of a listing uses
  them; later pages keep their own "page N of M" text, so every URL stays
  unique.

Rules for writing them:

- Describe what is actually on the page. The peacock collection has no
  beginner designs, so its description doesn't say "beginner-friendly".
- Don't call generated artwork "traditional" or "authentic". The styles
  (pulli, sikku, pookalam) are traditional; the drawings are original work.
- One natural phrase per search, not a list of keywords.

## 3. Content that helps the page

Collection pages can carry an `about` list of headed sections
(`[{ "heading": "…", "body": ["paragraph", …] }]`), shown under the designs.
The Margazhi collection uses it to explain the month, the kolam custom,
what the collection holds (including that the designs follow the styles
rather than reproducing particular historical kolams) and how a beginner can use it.

Before adding cultural or historical statements:

- Write only what is widely documented, and leave out origins and dates
  you can't support.
- Prefer "many households" or "often" over absolute claims.
- Never invent authorship, ratings or reviews.

Topics still worth a short section each, when someone can write them
carefully: what Pulli and Sikku Kolam are (partly covered by each style's
introduction and how-to), how dot grids work, Pongal kolam themes, peacock
rangoli styles.

## 4. Images and Google Images

- Files are named after the design's slug (`/images/kolams/woven-twenty.webp`),
  which is descriptive and stable. Series designs keep their own names
  rather than `margazhi-day-08-…`: a second copy under another name would be
  a duplicate image, and renaming would break the link if the day changed.
- Each image's alt text describes what is drawn and is stored once in
  `data/designs.json` (`artwork.alt`). It is also embedded in the image
  file's metadata, so changing alt text needs `npm run images:process`
  (validation tells you which ones).
- Listing images are 600 px thumbnails, served through the Next.js image optimiser
  (AVIF/WebP at responsive sizes), with fixed dimensions (no layout shift)
  and lazy loading below the first row. The main artwork on a design page
  and the home hero load first (`preload`).
- The sitemap lists each design's artwork for Google Images, and design
  pages carry `ImageObject` data: content URL, caption, creator, credit
  text and licence.

## 5. Structured data

All JSON-LD reflects visible page content and comes from the data.

| Page | Types |
| --- | --- |
| Home | `WebSite` and `Organization` (name, URL, logo), linked by `@id` |
| Styles, occasions, collections and their hubs | `CollectionPage` with `breadcrumb` (`BreadcrumbList`) and `mainEntity` (`ItemList` of the designs on that page) |
| Design | `BreadcrumbList` and `ImageObject` (creator is the site's `Organization` when Rangoli Atlas made it) |

Not used, on purpose: `aggregateRating`, `review`, `offers` (nothing to
rate or sell); `VisualArtwork` (Google doesn't use it, and `ImageObject`
already carries the licence and credit Google Images shows);
`SearchAction` (Google retired the sitelinks search box in 2024).
`npm run test:seo` fails if rating, review or price data ever appears.

## 6. Sitemap and robots

- `/sitemap.xml` lists the home page, Explore, every published style,
  occasion and collection (all pages of each), the About, Privacy and Terms
  pages, Submit (only when a contact email is set) and every design with
  its artwork.
- `lastModified` is the newest design date for listings and the design's
  own date for design pages. Informational pages have none, since there is
  no real date to give.
- Left out: Saved designs and the offline page (both `noindex`),
  search-result URLs, the search index file, unpublished pages and
  redirected URLs.
- `/robots.txt` allows everything except `/offline` and `/favourites`, so
  images, CSS and Next.js files are crawlable.
- All absolute URLs come from `SITE.url` (`constants/site.js`): the
  `NEXT_PUBLIC_SITE_URL` variable, else Vercel's production domain, else
  localhost for local builds. **Set `NEXT_PUBLIC_SITE_URL` before launch.**

## 7. Seasonal calendar

Publish seasonal designs **4–6 weeks before** the occasion, so Google has
time to crawl them. Collections stay up all year: no countdowns, and
canonical URLs never change after the festival.

| When to publish | For | Pages to grow |
| --- | --- | --- |
| July | Onam (Aug–Sep) | `/occasions/onam`, `/categories/pookalam` |
| September | Navaratri, Diwali (Oct–Nov) | `/occasions/navaratri`, `/occasions/diwali`, `/collections/lamps` |
| October | Karthigai Deepam (Nov–Dec) | `/occasions/karthigai-deepam` |
| November | Margazhi (mid-Dec to mid-Jan) | `/collections/30-days-of-margazhi-kolam` |
| December | Pongal, Mattu Pongal (mid-Jan) | `/occasions/pongal`, `/occasions/mattu-pongal` |
| March | Tamil New Year (mid-April) | `/occasions/tamil-new-year` |
| Before wedding seasons | Weddings | `/occasions/wedding`, `/collections/wedding-entrance` |
| All year | Daily kolam, peacock, floral, pulli | their pages |

Each year, add that year's Margazhi dates to `series.seasons` in
`data/collections.json` (check them against a Tamil calendar). Without
them, the "today is day N" line simply doesn't show; nothing else changes.

## 8. Tamil and other languages (later)

The site is English only (`<html lang="en-IN">`, `SITE.language`). There
is no language switcher, because there are no translated pages yet. When
Tamil content is ready:

1. Give each translated page its own URL, e.g. `/ta/kolam/<slug>`, and only
   publish pages that are fully translated (title, description, intro,
   alt text and steps).
2. Add translated fields next to the English ones in the data (for example
   `"ta": { "title": …, "description": … }`), so one record serves both
   languages.
3. Add `alternates.languages` to `pageMetadata()` so each page lists both
   versions (`hreflang="en-IN"`, `hreflang="ta-IN"`, plus `x-default`), and
   add the Tamil URLs to the sitemap.
4. Searches to plan for: பொங்கல் கோலம், மயில் கோலம், புள்ளி கோலம்,
   சிக்கு கோலம், தீபாவளி கோலம், மார்கழி கோலம், பூக்கோலம்.

## 9. Manual steps: Search Console and Bing

None of these have been done. They need the live site and your accounts.

**Google Search Console**

1. Deploy to Vercel and set `NEXT_PUBLIC_SITE_URL` (e.g.
   `https://rangoliatlas.example`). Redeploy.
2. In [Search Console](https://search.google.com/search-console), add a
   **URL prefix** property for that address (or a **Domain** property,
   verified with a DNS record at your domain registrar).
3. For a URL prefix property, choose **HTML tag** and copy the `content`
   value. Set it in Vercel as `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and
   redeploy, then click **Verify**.
4. **Sitemaps** → submit `sitemap.xml`.
5. **URL inspection** → test the home page, `/categories/pulli-kolam`,
   `/categories/sikku-kolam`, `/occasions/pongal` and
   `/collections/30-days-of-margazhi-kolam`. Check that the rendered page,
   canonical URL and structured data look right, then **Request indexing**.
6. Run a design page and a collection page through the
   [Rich Results Test](https://search.google.com/test/rich-results) to
   confirm the breadcrumbs and image metadata are read.
7. Check back weekly: **Pages** (what is indexed and why not),
   **Performance** (queries, clicks, impressions, also filtered by Image
   search), **Core Web Vitals** (real-visitor data, once there is enough
   traffic).

**Bing Webmaster Tools (optional)**

1. At [Bing Webmaster Tools](https://www.bing.com/webmasters), either
   **import from Google Search Console** (quickest), or add the site and
   choose the **HTML meta tag** method.
2. For the meta tag, set the `content` value as
   `NEXT_PUBLIC_BING_SITE_VERIFICATION` in Vercel and redeploy, then verify.
3. Submit `sitemap.xml`.

## 10. Analytics (optional, off by default)

No tracking script is included unless you set it up. See the README's
**Analytics** section: set `NEXT_PUBLIC_ANALYTICS_PROVIDER` (`plausible` or
`ga4`) and `NEXT_PUBLIC_ANALYTICS_ID`.

- **Plausible** (paid, or self-hosted) uses no cookies.
- **GA4** is free but sets cookies. Depending on where your visitors are
  (for example the EU or UK), you may need a consent banner first. Update
  the Privacy page to name the provider; the About page already does this
  automatically.

Search Console needs no script and is the main tool for search traffic.

## 11. Measured results (local production build)

Lighthouse 12, mobile emulation with simulated slow 4G, on `next start`
locally on 24 December 2026. Real visitors on Vercel's CDN will differ;
re-test with [PageSpeed Insights](https://pagespeed.web.dev/) after deploying.

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 92 | 100 | 100 | 100 | 3.3 s | 0 |
| 30 Days of Margazhi | 93 | 100 | 100 | 100 | 3.2 s | 0 |
| Design (`woven-twenty`) | 91 | 100 | 100 | 100 | 3.0 s | 0 |
| Pulli Kolam | 93 | 100 | 100 | 100 | 3.3 s | 0 |
| Explore | 89 | 100 | 100 | 100 | 3.8 s | 0 |

Pulli Kolam and Explore are from the first run; the other three were
re-run after fixing the accessibility issues it found (the design page
scored 93 before). Scores move a few points between runs.

## 12. What to do next, in order

1. Deploy, set `NEXT_PUBLIC_SITE_URL`, verify in Search Console and submit
   the sitemap (section 9).
2. Pongal is next (mid-January). Its 15 designs are live; inspect
   `/occasions/pongal` and `/occasions/mattu-pongal` in Search Console early,
   and add more Mattu Pongal designs (only 4 so far).
3. Add more designs where pages are thin: torans (3), urli and flower
   borders (4 each), Navaratri (5), peacock (4).
4. Hand-drawn or photographed work by artists, with credit. Original human
   work is what most distinguishes a design library in image search.
5. Short, careful introductions for Pongal kolam themes and peacock rangoli,
   written by someone who knows the traditions.
6. Tamil pages (section 8), once translations can be done properly.
