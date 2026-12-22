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
```

## Structure

```
app/                  Routes, layouts, metadata files (manifest, icons)
  designs/            Catalogue
  categories/[slug]/  Styles (Pulli Kolam, Sikku Kolam, …), statically generated
  occasions/[slug]/   Occasions (Pongal, Diwali, …), statically generated
  designs/[slug]/     Design page: artwork, facts, download, save, share
  search/             Client-side search (?q=)
  favourites/         Saved designs (client-side, localStorage)
  about/  offline/    About & credits; service worker offline fallback
components/
  brand/              Logo and logo mark
  home/               Homepage sections
  layout/             Header, footer, navigation
  designs/            Card, grid, save/share buttons, search, saved list
  ui/                 Generic building blocks (Container, PageHeader, …)
  pwa/                Service worker registration
constants/            Site identity, navigation, vocabularies, storage keys
data/                 Static JSON content — see data/README.md for the schema
hooks/                Client hooks (useFavourites)
lib/                  Data access + validation, favourites store, formatters
public/artwork/       designs/ (design SVGs), illustrations/, placeholders/ — see ARTWORK.md
public/icons/         PWA icons (generated from assets/brand)
public/sw.js          Service worker
assets/brand/         Source SVGs for icons
scripts/              Artwork generator (mirror-curve sikku kolam)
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
