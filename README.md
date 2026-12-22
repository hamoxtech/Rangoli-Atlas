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
npm run build   # production build (also validates /data)
npm run start   # serve the production build
npm run lint
npm test        # Explore logic: every filter combination, search, sort, URLs
npm run test:ui # Explore and design pages in a real browser (see tests/browser/explore.ui.mjs)
npm run test:seo # metadata, sitemap, structured data in the served HTML (needs npm start)
npm run test:pwa # manifest, install, service worker, real offline (starts its own server)
npm run artwork # regenerate generated designs, dot grids, guides and share images
npm run images  # regenerate share images only (after adding any artwork)
npm run brand   # regenerate the logo mark geometry and all app icons
```

## Structure

```
app/                  Routes, layouts, metadata files (manifest, icons)
  designs/            Explore: search, filters, sort, Load more (state in the URL)
  categories/[slug]/  Styles (Pulli Kolam, Sikku Kolam, …), statically generated
  occasions/[slug]/   Occasions (Pongal, Diwali, …), statically generated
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
data/                 Static JSON content — see data/README.md for the schema
hooks/                Client hooks (useFavourites, useExploreState)
lib/                  Data access + validation, explore logic, page metadata (metadata.js),
                      favourites store, formatters
tests/                Node test runner tests; tests/browser for browser checks
public/artwork/       designs/ (design SVGs), guides/ (dot grids + steps), illustrations/,
                      placeholders/ — see ARTWORK.md
public/og/designs/    1200×630 PNG link previews (npm run images)
proxy.js              Real 404 status for unknown /kolam/<slug> URLs
public/icons/         PWA icons (npm run brand)
public/sw.js          Service worker (hand-written, see "Offline and install")
public/og/site.png    Site-wide link preview
assets/brand/         Icon SVGs written by scripts/generate-brand.mjs
constants/brand-mark.js  Logo mark geometry (generated; used by LogoMark and the icons)
scripts/              Artwork + guide generator (mirror-curve sikku kolam), share images,
                      brand mark and icons
```

## SEO

- Every page builds its metadata with `pageMetadata()` in `lib/metadata.js`:
  its own title, description, canonical URL, Open Graph and Twitter/X tags
  and a 1200×630 PNG preview (`npm run images`).
- Structured data: `WebSite` on the home page, `BreadcrumbList` on design,
  category and occasion pages, `ImageObject` (with licence and credit) on
  design pages.
- `/sitemap.xml` (with artwork images) and `/robots.txt` are generated from
  the data. Styles and occasions with no designs yet are `noindex, follow`
  and left out of the sitemap until designs are added, so they never show in
  search as empty pages. Saved designs and the offline page are `noindex`.
- All content is server-rendered: design pages, guides and related links are
  in the static HTML. `npm run test:seo` checks this on every sitemap page.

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
- Caches are capped (60 pages, 300 files). Change `VERSION` in `sw.js` to
  clear them after a breaking change.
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
