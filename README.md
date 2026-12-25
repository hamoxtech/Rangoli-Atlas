# Rangoli Atlas

**Discover. Create. Celebrate.**

Rangoli Atlas is a digital collection and discovery platform for traditional
and contemporary Rangoli, Kolam, Pulli Kolam, Sikku Kolam, Kolangal,
colourful Rangoli patterns and festival artwork. It helps people discover
designs, learn traditional patterns, explore colour combinations and download
designs for inspiration and practice. Frontend only: static JSON data, SVG artwork, favourites in
`localStorage`, installable as a PWA. No backend, accounts or paid services.

## Stack

- Next.js 16 (App Router, Turbopack, Cache Components), JavaScript
- React 19
- Tailwind CSS 4 (configured in `app/globals.css`, no config file)
- ESLint (`eslint-config-next/core-web-vitals`)

## Scripts

```bash
npm run dev     # development server on http://localhost:3000
npm run validate # check all content and image files (runs before every build)
npm run build   # production build (validates /data first)
npm run start   # serve the production build
npm run lint
npm test        # unit tests: Explore logic (every filter combination), content validation,
                #   publishing rules, pagination, schema
npm run test:ui # Explore and design pages in a real browser (see tests/browser/explore.ui.mjs)
npm run test:seo # metadata, sitemap, structured data in the served HTML (needs npm start)
npm run test:install # install card: timing, Maybe Later, installed, iOS steps
npm run test:pwa # manifest, install, service worker, real offline (starts its own server)
npm run test:a11y     # 360–1440 px: overflow, tap targets, contrast, alt, keyboard, reduced motion
npm run test:journeys # navigation, share, download, Saved designs, listings (SCALE_URL: pagination)
npm run test:speed    # Explore search/filter speed at 30–5000 designs (Node)
npm run test:scale    # builds copies with 30/100/500 synthetic designs; reports sizes
npm run artwork # regenerate the sikku kolams, their guides, then all images
node scripts/generate-library.mjs # regenerate the pulli kolams, colour and freehand rangolis
node scripts/generate-library2.mjs # regenerate pookalam, flower decorations, cows, birds and borders
npm run images  # watermarked public images from assets/source-images, then share images
npm run images:process -- --dry-run # see what would change (also --only=, --force, --prune)
npm run brand   # regenerate the logo mark geometry and all app icons
```

Browser tests (`test:ui`, `test:seo`, `test:a11y`, `test:journeys`) need
`npm run start` and a Chromium browser started with
`--remote-debugging-port`; set `APP_URL` and `CDP_URL` (see the top of each
file).

Content (designs, styles, collections, images) is documented in
[`data/README.md`](data/README.md).

## Structure

```
app/                  Routes, layouts, metadata files (manifest, icons)
  designs/            Explore: search, filters, sort, Load more (state in the URL)
  categories/[slug]/[[...page]]/   Styles (Pulli Kolam, Sikku Kolam, …), 48 designs
                                   per page: /categories/<slug>/page/2 …
  occasions/[slug]/[[...page]]/    Occasions (Pongal, Diwali, …), paginated the same way
  collections/[slug]/[[...page]]/  Cross-style collections (beginner, festival, …)
  search-index.json/  Static JSON of every design's search record, built at build
                      time; loaded by Explore and Saved designs in the browser
  kolam/[slug]/       Design page: artwork viewer, facts, dot grid, steps, download,
                      save, share, related (old /designs/<slug> URLs redirect)
  sitemap.js, robots.js  Sitemap with image entries; robots.txt
  favourites/         Saved designs (client-side, localStorage)
  about/  offline/    About & credits; service worker offline fallback
components/
  brand/              Logo and logo mark
  home/               Homepage sections
  layout/             Header, footer, navigation
  designs/            Card, grid, save/share buttons, saved list
  design-detail/      Artwork viewer, facts list, drawing guide
  explore/            Explore gallery, filter panel and dialog, search box
  ui/                 Generic building blocks (Container, PageHeader, …)
  pwa/                Service worker registration
constants/            Site identity, navigation, vocabularies, storage keys
data/                 Static JSON content: see data/README.md (content guide) and
                      data/schema/design.schema.json
hooks/                Client hooks (useFavourites, useExploreState)
lib/                  Data access (data.js) + validation (validate-data.js), publishing
                      rules (catalogue.js), pagination, artwork helpers, explore logic,
                      page metadata, favourites store, formatters
tests/                Node test runner tests; tests/browser for browser checks;
                      tests/scale for size and speed tests with synthetic catalogues
public/images/        Watermarked public images made by npm run images: kolams/, rangolis/,
                      festivals/ (main + print + colourways), thumbnails/
public/artwork/       guides/ (dot grids + steps), illustrations/ — see ARTWORK.md
public/og/designs/    1200×630 PNG link previews (npm run images)
proxy.js              Real 404 status for unknown designs, unpublished listings and
                      out-of-range /page/N URLs
public/icons/         PWA icons (npm run brand)
public/sw.js          Service worker (hand-written, see "Offline and install")
public/og/site.png    Site-wide link preview
assets/brand/         Icon SVGs written by scripts/generate-brand.mjs
assets/source-images/ Clean originals (never public, never modified): kolams/, rangolis/, festivals/
assets/image-manifest.json  Hashes of every generated image (idempotent reruns)
assets/unverified/    Artwork with unknown rights, listed in data/unverified.json; never published
constants/brand-mark.js  Logo mark geometry (generated; used by LogoMark and the icons)
scripts/              Content + file validation (validate-content.mjs), generators
                      (generate-artwork.mjs: sikku kolam; generate-library.mjs with kolam/
                      and rangoli/: pulli kolam, colour and freehand rangoli), the image
                      pipeline (process-images.mjs, images/: watermark, fingerprints),
                      share images, brand and icons
```

## Growing the library

The site is built to grow to thousands of designs without code changes
(measured with `npm run test:scale` and `npm run test:speed`):

- **Page weight stays flat.** Design pages are about 13 KB of HTML (gzip)
  at any library size. Listing pages show 48 designs per page on static,
  crawlable `/page/N` URLs. Explore and Saved designs don't embed the
  catalogue: they fetch `/search-index.json` once, only when used (about
  0.7 KB per design before compression).
- **Filtering stays fast.** Search, filters and sorting run in the browser;
  at 5,000 designs a full search, filter and re-sort takes about 13 ms in
  Node (roughly 55 ms on a mid-range phone).
- **Only visible images load.** Cards load lazily; the first row loads
  immediately to avoid a late largest paint. The full-size viewer image
  loads only when opened.
- **Build time grows with the library** (one static page per design): 500
  designs built in 25–120 s on the development machine, depending on the
  build cache and other load.

## SEO

Strategy, landing pages per search topic, writing rules, the seasonal
calendar and the manual Search Console steps are in **[SEO.md](SEO.md)**.

- Every page builds its metadata with `pageMetadata()` in `lib/metadata.js`:
  its own title, description, canonical URL, Open Graph and Twitter/X tags
  and a 1200×630 PNG preview (`npm run images`).
- Titles: `<page> | Rangoli Atlas`; listing pages can override their title
  and description with an `seo` block in the data (validated: no site name,
  70/160 characters). Designs in a series lead with their day.
- Structured data: `WebSite` + `Organization` on the home page;
  `CollectionPage` (with `BreadcrumbList` and an `ItemList` of the designs
  shown) on style, occasion and collection pages and their hubs;
  `BreadcrumbList` + `ImageObject` (name, caption, creator, credit,
  licence) on design pages. Only facts from the data: no ratings, reviews or
  invented authorship.
- An occasion can name a collection as its `landing` page (Margazhi → 30
  Days of Margazhi): it gets no page of its own, links go to the collection
  and the old URL redirects there (308).
- **Which listing pages exist** is decided in one place, `lib/catalogue.js`:
  styles and occasions need at least one design; collections need three, and
  must not repeat another page's designs. Pages that don't qualify are not
  generated, linked or listed in the sitemap, and their URLs return a real
  404 (`proxy.js`). They appear by themselves when designs are added.
- `/sitemap.xml` (with each design's artwork for Google Images) and
  `/robots.txt` are generated from the data. Saved designs and the offline
  page are `noindex`.
- **Images:** published artwork is watermarked WebP made from the originals
  in `assets/` (see ARTWORK.md), named after the design's slug, with its
  alt text, title and credit embedded as image metadata. Cards use 600 px
  thumbnails through the Next.js image optimiser (AVIF/WebP at responsive
  sizes), with fixed dimensions (no layout shift) and lazy loading below the
  first row. Link previews are 1200×630 PNGs.
- All content is server-rendered: design pages, guides and related links are
  in the static HTML. `npm run test:seo` checks every sitemap page (metadata,
  one h1, heading order, alt text, structured data), follows every internal
  link, and checks that unpublished pages are real 404s.

## Offline and install

The site is an installable PWA (`app/manifest.js`, icons in `public/icons`)
and works fully without it. `public/sw.js` is hand-written with no
dependencies, as in the Next.js PWA guide:

- **Pages:** network first. Online, visitors always get the current page,
  so new and edited designs appear straight away. The cached copy is only
  used offline; pages never visited fall back to `/offline`.
- **Assets:** hashed `/_next/static` files (JS, CSS, fonts) are cached once;
  artwork and icons are served from cache and refreshed in the background.
- **Shell:** the home and offline pages and the files they need are cached on
  install, and the first page a visitor lands on is cached too.
- Caches are capped (60 pages, 300 files) and offline copies older than 30
  days are dropped. Change `VERSION` in `sw.js` to clear them after a
  breaking change.
- **Install card** (`components/pwa/InstallPrompt.js`, rules in
  `lib/install-prompt.js`): "Keep Rangoli Atlas close!" appears only after
  3 pages (or 2 designs) and 30 seconds in one visit, and only where the
  browser offers installing, or as Share → Add to Home Screen steps in iPhone
  and iPad Safari. "Maybe Later" hides it for 30 days; it never shows once
  installed or when running as the app. `npm run test:install` covers it.
- The worker registers only in production builds. `npm run test:pwa` checks
  installability and real offline behaviour with the server stopped.

## Content rules

Only publish artwork you have the right to share. Each design carries an
author and licence, and the build fails if either is missing or a reference
is wrong. See [`data/README.md`](data/README.md).

## Environment variables (optional)

| Name                        | Purpose                                         |
| --------------------------- | ----------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`      | Absolute site URL for metadata and Open Graph   |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Shows a takedown contact on the About page      |
| `NEXT_PUBLIC_ANALYTICS_PROVIDER` | `plausible` or `ga4`; analytics is off unless set |
| `NEXT_PUBLIC_ANALYTICS_ID`  | Plausible site domain or GA4 measurement ID     |
| `NEXT_PUBLIC_ANALYTICS_SRC` | Optional script URL (e.g. self-hosted Plausible) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Search Console HTML-tag code (see SEO.md) |
| `NEXT_PUBLIC_BING_SITE_VERIFICATION` | Bing Webmaster Tools meta-tag code |

### Analytics (off by default)

No tracking script is included unless both analytics variables are set at
build time. When they are, `components/analytics/Analytics.js` loads the
provider after the page is interactive and reports Save, Share and Download
clicks (any element with `data-track="event_name"`) plus real-visitor Core
Web Vitals (LCP, CLS, INP). That code is a separate chunk that is never
downloaded while analytics is off. The About page's privacy section states
which, if any, analytics is used. If you enable GA4, you may need a cookie
consent banner, depending on where your visitors are.

## Deploy

Push to a Git repository and import it in Vercel. No extra configuration is
needed.

## Brand

- Name: **Rangoli Atlas** (short name the same). Tagline: *Discover. Create.
  Celebrate.* Both live in `constants/site.js`; the header, footer,
  metadata, manifest and share card all read them from there.
- Mark: a five-dot sikku kolam, one line forming four petals that point like
  a compass rose, with a mustard centre (`npm run brand`).
- Palette: warm ivory, terracotta, deep maroon and muted mustard
  (`app/globals.css`). Cormorant Garamond for headings, Mukta for text.
- Saved designs from before the rename (stored under the old
  `dot-and-lines:favourites:v1` key) are moved to the new key on first load;
  see `LEGACY_STORAGE_KEYS` in `constants/storage.js`.
