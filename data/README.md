# Content guide

All content is static JSON in this folder plus image files in
`public/artwork/`. Adding designs, styles, occasions or collections never
requires changing a page or component: pages, filters, search, the sitemap
and cross-links all follow from the data.

| File               | Contents                                          |
| ------------------ | ------------------------------------------------- |
| `designs.json`     | Individual designs (one entry per artwork)        |
| `categories.json`  | Styles (Pulli Kolam, Colour Rangoli…): the one place styles are defined |
| `families.json`    | The two traditions styles belong to: Kolam and Rangoli |
| `occasions.json`   | Festivals, seasons and occasions                  |
| `collections.json` | Cross-style groups: beginner, festival, floral, regional… |
| `guides.json`      | Dot grids and step-by-step guides, keyed by design slug |
| `explore.json`     | Explore filters, sorts, page size and search suggestions |
| `home.json`        | Homepage curation                                 |
| `schema/design.schema.json` | JSON Schema for `designs.json` (editor help) |

Controlled vocabularies (difficulty, palette, grid types, motifs, shapes,
regions, licences) live in `constants/designs.js`.

## Adding designs: the process

1. **Check the rights.** Only add artwork you may publish: your own, a
   contributor's with their agreement (`original`), or openly licensed
   (`CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`). Never copy designs from books,
   websites or social media without permission.
2. **Name and add the files** (see *Image files* below) in
   `public/artwork/designs/`.
3. **Add the record** to `designs.json` (examples below). Only write what you
   know: leave out a dot grid you haven't counted, a drawing time nobody
   timed, colours you're guessing.
4. **Run `npm run validate`.** It checks every record and every file, and
   explains each problem. It also runs automatically before every build, so
   bad data can't be deployed.
5. **Run `npm run images`** to create the link-preview PNG
   (`public/og/designs/<slug>.png`).
6. Optional: a dot grid and step-by-step guide in `guides.json` (only for
   designs whose structure is known).

What then happens automatically:

- the design gets its page at `/kolam/<slug>`, an entry in the sitemap
  (with its image) and in the search index;
- it appears in its style, occasion and collection pages, paginated 48 per
  page (`/categories/<style>/page/2`…);
- a style, occasion or collection that gains its first designs gets its own
  page, appears in navigation and Explore filters, and enters the sitemap.
  Until then it has no page and its URL is a 404.

Adding 100 designs is 100 records and their files; nothing else changes.

## Design records

`data/schema/design.schema.json` describes every field; point your editor at
it for autocomplete (VS Code: `"json.schemas": [{ "fileMatch": ["data/designs.json"], "url": "./data/schema/design.schema.json" }]`).
The build's validator (`lib/validate-data.js`) is the authority and also
checks references and files.

| Field | Required | Rules |
| --- | --- | --- |
| `slug` | yes | Unique ID and URL. Lowercase words joined by hyphens. Never change it after publishing (saved designs and links use it). |
| `title` | yes | Unique (becomes the page title). Use numerals: "25-dot single line". |
| `category` | yes | A style slug from `categories.json`. |
| `occasions` | yes | Occasion slugs from `occasions.json`; may be `[]`. |
| `difficulty` | yes | `beginner`, `intermediate` or `advanced`. |
| `grid` | yes | The dot grid, or `null` for freehand designs. `type`, `size` (dots in the widest row) and `dots` (total) are required; `rows`, `columns`, `layout` optional. |
| `palette` | yes | `white` (white only, like rice flour) or `colour`. |
| `artwork` | yes | `src`, `width`, `height` (pixels, matching the file) and `alt` (what the design looks like). |
| `description` | yes | One or two plain sentences. |
| `credit` | yes | `author`, `license`; optional `sourceUrl` (https) and `note`. |
| `addedOn` | yes | `YYYY-MM-DD`. Drives "Newest". |
| `tags` | no | Up to 12 extra search words, lowercase-with-hyphens. |
| `loops` | no | Closed lines in a dot-grid kolam (1 = one continuous line). Not for freehand. |
| `colours` | no | `[{ "name": "Marigold", "hex": "#f2a516" }]`: shown as swatches, searchable. |
| `shape` | no | `circular`, `square`, `diamond`, `star`, `border` or `freeform`. |
| `motifs` | no | `geometric`, `floral`, `figurative`, `lamp`. Feeds collections such as Floral. |
| `regions` | no | Traditions, e.g. `tamil-nadu`, `maharashtra`. Feeds regional collections. |
| `thumbnail` | no | Smaller card image for big photos: `src`, `width`, `height`. |
| `download` | no | `{ "src": … }` a separate file for the Download button (e.g. print-size PNG). |
| `featured` | no | `true` lifts it in Explore's "Recommended" order. |
| `drawingTime` | no | `{ "minutes": 15, "verifiedBy": "who timed it" }`: only if actually timed. |

Missing optional information is simply not shown. Nothing is estimated or
filled in.

### Example: dot-grid kolam

```json
{
  "slug": "five-dot-diamond-sikku",
  "title": "5-dot diamond sikku",
  "category": "sikku-kolam",
  "occasions": ["everyday", "margazhi"],
  "tags": ["diamond", "single-line"],
  "difficulty": "beginner",
  "grid": { "type": "diamond", "size": 5, "rows": 5, "dots": 13, "layout": "1-3-5-3-1 diamond" },
  "loops": 1,
  "palette": "white",
  "motifs": ["geometric"],
  "regions": ["tamil-nadu"],
  "artwork": { "src": "/artwork/designs/five-dot-diamond-sikku.svg", "width": 800, "height": 800,
               "alt": "A single white line looping around a 1-3-5-3-1 diamond of dots" },
  "description": "One continuous line weaves around thirteen dots.",
  "credit": { "author": "Contributor name", "license": "original", "sourceUrl": null },
  "addedOn": "2026-12-22"
}
```

### Example: freehand colour rangoli (a photograph)

No dot grid, so `grid` is `null` and there are no `loops` or guide. Colour,
shape and motif metadata are optional.

```json
{
  "slug": "lotus-diya-rangoli",
  "title": "Lotus and diya rangoli",
  "category": "colour-rangoli",
  "occasions": ["diwali"],
  "tags": ["lotus", "diya"],
  "difficulty": "intermediate",
  "grid": null,
  "palette": "colour",
  "colours": [{ "name": "Lotus pink", "hex": "#d94f7c" }, { "name": "Marigold", "hex": "#f2a516" }],
  "shape": "circular",
  "motifs": ["floral", "lamp"],
  "artwork": { "src": "/artwork/designs/lotus-diya-rangoli.jpg", "width": 2000, "height": 2000,
               "alt": "A pink lotus at the centre ringed by yellow petals, with four lit lamps around it" },
  "thumbnail": { "src": "/artwork/designs/lotus-diya-rangoli-thumb.webp", "width": 600, "height": 600 },
  "description": "A lotus in coloured powder with four lamps, for Diwali evenings.",
  "credit": { "author": "Artist name", "license": "CC-BY-4.0", "sourceUrl": "https://example.org/artist" },
  "addedOn": "2026-12-22"
}
```

## Image files

**Naming.** Every file for a design lives in `public/artwork/designs/` and
starts with the design's slug. The validator enforces this.

| File | Name |
| --- | --- |
| Artwork (required) | `<slug>.svg`, or `.png`, `.jpg`, `.webp`, `.avif` for photos |
| Card thumbnail (optional) | `<slug>-thumb.webp` |
| Separate download (optional) | `<slug>-print.png` (or any supported format) |
| Guide images | `public/artwork/guides/<slug>/grid.svg`, `step-1.svg`… |
| Link preview (generated) | `public/og/designs/<slug>.png` via `npm run images` |

**Guidelines.**

- **Line art: SVG.** Clean vectors with a `viewBox`, no embedded raster
  images and no scripts. A few KB, sharp at any size, served as-is.
- **Photos of drawn rangoli: JPEG, WebP or AVIF, about 2000 px on the long
  side.** The site creates AVIF/WebP at the sizes each screen needs. Crop
  square where possible: cards are square and crop other shapes to the
  centre (the design page always shows the whole image). Over 1.5 MB
  triggers a warning.
- **Thumbnails** are optional (the site resizes rasters itself). Add one when
  the card should show a different crop, at about 600 px.
- `width`/`height` must match the file's real proportions, or the build fails
  (mismatches cause layout shift and cropping). The validator reads both SVG
  and raster sizes.
- Alt text describes what is drawn ("A single white line weaving around 9
  dots…"), not "image of rangoli".
- Files that no design uses are reported as warnings.

## Styles (`categories.json`)

Each style has `slug`, `name`, `family` (`kolam` or `rangoli`), `summary`,
`description`, optional `aliases`, `howTo` steps and `image`, and `order`.
Without an `image`, the style uses its first design's artwork. A new style
with no designs is listed as "not in the atlas yet" (no page, no link); its
page, homepage tile and Explore filter option appear automatically once it
has designs. Explore's listed options (`explore.json`) keep their labels;
styles not listed there get an option named after the style.

## Occasions (`occasions.json`)

`slug`, `name`, `summary`, `kind` (`daily`, `festival`, `season` or
`ceremony`) and `order`. An occasion gets a page once a design uses it.

## Collections (`collections.json`)

A collection is a page at `/collections/<slug>` that groups designs across
styles: easy designs, festival designs, floral, geometric, regional.

```json
{
  "slug": "floral",
  "name": "Floral designs",
  "title": "Floral {kind} designs",
  "description": "One sentence for listings and search results.",
  "intro": ["Opening paragraph shown under the heading.", "More paragraphs…"],
  "tips": ["Optional practical tips."],
  "match": { "motif": "floral" }
}
```

- `match` selects designs by exactly one of `difficulty`, `category`,
  `palette`, `motif`, `region` or `occasionKind` (`festival`, `daily`…).
  Use `designs` (an ordered list of slugs) instead for a hand-picked set.
- `{kind}` in the title becomes "Kolam", "Rangoli" or "Rangoli and Kolam",
  depending on the designs it actually holds.
- **Publishing rules** (`lib/catalogue.js`): a collection gets a page only
  with at least 3 designs, and only if its designs are not exactly the same
  as a style, occasion or earlier collection page. Otherwise it would be an
  empty or duplicate page. Until then it has no page, link or sitemap entry,
  and its URL is a 404. It appears automatically once enough distinct
  designs exist. Styles and occasions get a page once they have one design.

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
- `browse` — tiles in order. `{ "category": slug }`, `{ "collection": slug }`
  (optional `image`), or a custom tile with `title`, `summary`, `href` and
  `image`. Styles and collections without a page are skipped.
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
