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
| `explore.json`     | Explore filters, sorts, page size and search suggestions |
| `guides.json`      | Dot grids and step-by-step guides, keyed by design slug |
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
  "grid": { "type": "diamond", "size": 5, "rows": 5, "dots": 13, "layout": "1-3-5-3-1 diamond" },
  "palette": "white",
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
  `diamond` or `none` (freehand). `dots` (total) and `size` (dots in the
  widest row: what "a 5-dot kolam" means, used by the Explore filter) are
  required;
  `rows`, `columns` and `layout` are optional. Use `null` for designs with
  no dot grid.
- `palette` — `white` (white only, like rice flour) or `colour`.
- `loops` — optional; number of closed lines (1 = one continuous line).
- `artwork.alt` — describes what the design looks like, for screen readers.
- `credit.license` — one of `original`, `CC0-1.0`, `CC-BY-4.0`,
  `CC-BY-SA-4.0`. **Only add artwork you have the right to publish.** Do not
  copy designs from books, websites or social media without permission.
- `addedOn` — ISO date (`YYYY-MM-DD`).
- `drawingTime` — optional `{ "minutes": 15, "verifiedBy": "who timed it" }`.
  Only add it when someone has actually drawn and timed the design; it is
  never estimated. Without it, the page shows no drawing time.
- Titles must be unique (they become page titles). After adding artwork run
  `npm run images` for the link-preview PNG; `npm test` checks it exists.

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

## Explore (`explore.json`)

- `pageSize` — designs per "Load more" step.
- `filters` — groups shown in order. Within a group options are OR-ed;
  across groups they are AND-ed. Each option has one `match` rule:
  `category`, `difficulty`, `palette`, `gridSize` (dots across),
  `occasionKind` (e.g. `festival`, from `occasions.json`), or
  `gridSizeOther: true` (a dot grid whose size no sibling option lists).
  Group ids become URL parameters (`?difficulty=beginner,advanced`).
- `sorts` — must include `recommended` (the default).
- `suggestions` — example searches shown under the empty search box.

Occasions need a `kind`: `daily`, `festival`, `season` or `ceremony`.

## Dot grids and guides (`guides.json`)

Keyed by design slug. Only designs whose structure is known (they have a
`grid`) may have one; never write steps for a pattern you can't trace.

```json
"nine-dot-knot": {
  "source": "generated",
  "dotGrid": { "src": "/artwork/guides/nine-dot-knot/grid.svg", "width": 600, "height": 600,
               "alt": "…", "caption": "Mark 9 dots in 3 rows of 3. …" },
  "steps": [{ "title": "Start the line", "body": "…", "image": { "src": "…/step-1.svg", "width": 600, "height": 600, "alt": "…" } }]
}
```

`source` is `generated` (traced from the line by `scripts/generate-artwork.mjs`,
which rewrites this file) or `artist` (hand-made; add by hand). Images live in
`public/artwork/guides/<slug>/`. Designs without a guide show the style's
general tips, labelled as such.
