# Design data

All content is static JSON, read at build time by `lib/data.js`. Pages never
import these files directly; they go through the getters in `lib/data.js`,
which validate references and fail the build on bad data.

| File               | Contents                                          |
| ------------------ | ------------------------------------------------- |
| `families.json`    | The two traditions: Kolam and Rangoli             |
| `categories.json`  | Styles within a family, with how-to steps         |
| `occasions.json`   | Festivals and occasions designs are suited to     |
| `designs.json`     | Individual designs (one entry per artwork)        |
| `collections.json` | Curated, ordered groups of designs                |
| `home.json`        | Homepage curation: hero, browse tiles, featured, occasions, beginner copy |

## Adding a design

1. Put the SVG in `public/artwork/designs/<slug>.svg`. Keep it a clean vector
   with a `viewBox`, no embedded raster images and no scripts.
2. Add an entry to `designs.json`:

```json
{
  "slug": "five-dot-diamond-sikku",
  "title": "Five-dot diamond sikku",
  "category": "sikku-kolam",
  "occasions": ["everyday", "margazhi"],
  "tags": ["diamond", "single-line", "beginner-friendly"],
  "difficulty": "beginner",
  "grid": { "type": "diamond", "rows": 5, "dots": 13, "layout": "1-3-5-3-1 diamond" },
  "loops": 1,
  "artwork": {
    "src": "/artwork/designs/five-dot-diamond-sikku.svg",
    "width": 800,
    "height": 800,
    "alt": "A single line looping around a 1-3-5-3-1 diamond of dots"
  },
  "description": "One continuous line weaves around thirteen dots.",
  "credit": {
    "author": "Contributor name",
    "license": "original",
    "sourceUrl": null
  },
  "addedOn": "2026-12-22",
  "featured": false
}
```

### Field rules

- `slug` — unique, lowercase, hyphenated. Used in URLs.
- `category` — must match a `slug` in `categories.json`.
- `occasions` — each must match a `slug` in `occasions.json`. May be empty.
- `difficulty` — `beginner`, `intermediate` or `advanced`.
- `grid` — describes the dot grid. `type` is `square`, `staggered`,
  `diamond` or `none` (freehand). `dots` is required (shown on cards);
  `rows`, `columns` and `layout` are optional. Use `null` for designs with
  no dot grid.
- `loops` — optional; number of closed lines (1 = one continuous line).
- `artwork.alt` — describes what the design looks like, for screen readers.
- `credit.license` — one of `original`, `CC0-1.0`, `CC-BY-4.0`,
  `CC-BY-SA-4.0`. **Only add artwork you have the right to publish.** Do not
  copy designs from books, websites or social media without permission.
- `addedOn` — ISO date (`YYYY-MM-DD`).

## Adding a collection

```json
{
  "slug": "margazhi-mornings",
  "title": "Margazhi mornings",
  "description": "Designs for the month of morning kolams.",
  "designs": ["five-dot-diamond-sikku"]
}
```

`designs` is an ordered list of design slugs; each must exist.

## Images on categories and homepage tiles

An image is either a reference to a design, which reuses its artwork:

```json
"image": { "design": "diamond-of-twenty-five" }
```

or a file under `/artwork/`, with `"placeholder": true` for temporary art
(the UI then shows a "Placeholder" badge):

```json
"image": { "src": "/artwork/placeholders/colour-rangoli.svg", "alt": "…", "placeholder": true }
```

## Homepage (`home.json`)

- `hero.design` — the design shown in the hero.
- `browse` — tiles in order. `{ "category": slug }`, or a custom tile with
  `title`, `summary`, `href` and `image`.
- `featured` — design slugs, in order (four fit one row on desktop).
- `occasions` — occasion slugs. Each tile uses its first design's artwork.
- `beginner` — heading, intro and steps. Designs are every `beginner` design.
