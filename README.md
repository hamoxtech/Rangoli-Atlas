# Dot & Lines

A digital sketchbook for discovering Rangoli, Kolam, Pulli Kolam and Sikku
Kolam designs. Frontend only: static JSON data, SVG artwork, favourites in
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
npm run artwork # regenerate generated designs, dot grids, guides and share images
npm run images  # regenerate share images only (after adding any artwork)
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
lib/                  Data access + validation, explore logic, favourites store, formatters
tests/                Node test runner tests; tests/browser for browser checks
public/artwork/       designs/ (design SVGs), guides/ (dot grids + steps), illustrations/,
                      placeholders/ — see ARTWORK.md
public/og/designs/    1200×630 PNG link previews (npm run images)
proxy.js              Real 404 status for unknown /kolam/<slug> URLs
public/icons/         PWA icons (generated from assets/brand)
public/sw.js          Service worker
assets/brand/         Source SVGs for icons
scripts/              Artwork + guide generator (mirror-curve sikku kolam), share images
```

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
