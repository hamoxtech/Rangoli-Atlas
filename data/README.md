# Content guide

All content is static JSON in this folder plus original images in
`assets/source-images/`, from which `npm run images` makes the public files. Adding designs, styles, occasions or collections never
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

1. **Check the rights.** Only publish artwork you may publish: your own, a
   contributor's with their agreement (`original`), or openly licensed
   (`CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`), with the source recorded. Never
   copy designs from Google Images, Pinterest, other websites or books and
   assume they are free. If the rights are unknown, the file goes in
   `assets/unverified/` and a line in `data/unverified.json` (see
   *Unverified artwork* below): it is never published.
2. **Put the clean original** in `assets/source-images/<folder>/<slug>.<ext>`
   (folders: `kolams`, `rangolis`, `festivals`). This folder is never public.
3. **Add the record** to `designs.json` (examples below) with `source.file`
   and the artwork's `alt` text. Only write what you know: leave out a dot
   grid you haven't counted, a drawing time nobody timed, colours you're
   guessing.
4. **Run `npm run images`.** It makes the public images (main, card
   thumbnail, print download, any colourways, and the link preview), adds the
   watermark where allowed, and fills in `src`, `width` and `height`.
5. **Run `npm run validate`.** It checks every record and every file,
   including broken images and duplicates, and explains each problem. It also
   runs before every build, so bad data can't be deployed.
6. Optional: a dot grid and step-by-step guide in `guides.json` (only for
   designs whose structure is known).

Adding a hundred designs is a hundred originals and a hundred records:
pages, filters, search, collections, related designs and the sitemap all
follow from the data.

## Design records

`data/schema/design.schema.json` describes every field; point your editor at
it for autocomplete (VS Code: `"json.schemas": [{ "fileMatch": ["data/designs.json"], "url": "./data/schema/design.schema.json" }]`).
The build's validator (`lib/validate-data.js`) is the authority and also
checks references and files.

| Field | Required | Rules |
| --- | --- | --- |
| `slug` | yes | Unique ID and URL. Lowercase words joined by hyphens. Never change it after publishing (saved designs and links use it). |
| `title` | yes | Unique (becomes the page title). |
| `category` | yes | A style slug from `categories.json`. |
| `occasions` | yes | Occasion slugs from `occasions.json`; may be `[]`. |
| `difficulty` | yes | `beginner`, `intermediate` or `advanced`. |
| `grid` | yes | The dot grid, or `null` for freehand designs. `type` (`square`, `diamond`: ner pulli; `staggered`: idukku pulli), `size` (dots in the widest row) and `dots` (total) are required; `rows`, `columns`, `layout` optional. |
| `palette` | yes | `white` (white only, like rice flour) or `colour`. |
| `artworkType` | yes | How it was made: `generated` (by a script), `digital-illustration`, `photograph` or `scan`. Shown on the page. |
| `source` | yes | `{ "file": "<folder>/<slug>.<ext>" }`, the original in `assets/source-images/`. Optional `watermark: { position, style }` (see below). |
| `artwork` | yes | `alt` (what the design looks like) is yours to write; `src`, `width`, `height` are filled in by `npm run images`. |
| `thumbnail`, `download` | yes | Filled in by `npm run images`. |
| `description` | yes | One or two plain sentences. |
| `credit` | yes | `author`, `license`; optional `sourceUrl` (https), `note` and `watermark` (`true`: the artist allows our mark; `false`: never add it). |
| `addedOn` | yes | `YYYY-MM-DD`. Drives "Newest". |
| `tags` | no | Up to 12 extra search words, lowercase-with-hyphens. |
| `loops` | no | Closed lines in a sikku kolam (1 = one continuous line). |
| `colours` | no | Up to 12 `{ "name": "Marigold", "hex": "#f2a516" }`: shown as swatches, searchable. |
| `shape` | no | `circular`, `square`, `diamond`, `hexagon`, `star`, `border` or `freeform`. |
| `motifs` | no | `geometric`, `floral`, `figurative`, `lamp`, `mandala`, `peacock`, `paisley`, `bird`, `animal`. Feeds collections. |
| `regions` | no | Traditions, e.g. `tamil-nadu`, `maharashtra`. Only when known. |
| `variants` | no | Up to 6 alternate colourways: `{ "id", "label", "source": { "file": "<folder>/<slug>-<id>.<ext>" }, "colours" }`; `image` is filled in by `npm run images`. |
| `featured` | no | `true` lifts it in Explore's "Recommended" order and the style page's Featured row. |
| `drawingTime` | no | `{ "minutes": 15, "verifiedBy": "who timed it" }`: only if actually timed. |

Missing optional information is simply not shown. Nothing is estimated or
filled in: dot-based designs carry their dot grid; freehand and colour
designs carry colours, shape and motifs instead, and are never forced into a
grid.

### Example: dot-grid kolam

```json
{
  "slug": "nineteen-dot-hexagon-arms",
  "title": "19-dot hexagon with arms",
  "category": "pulli-kolam",
  "occasions": ["everyday"],
  "tags": ["idukku-pulli", "dot-joining"],
  "difficulty": "beginner",
  "grid": { "type": "staggered", "size": 5, "rows": 5, "dots": 19, "layout": "3-4-5-4-3 staggered rows" },
  "palette": "white",
  "shape": "hexagon",
  "motifs": ["geometric"],
  "artworkType": "generated",
  "source": { "file": "kolams/nineteen-dot-hexagon-arms.svg" },
  "artwork": { "alt": "White lines join neighbouring dots in a 3-4-5-4-3 grid of 19 dots…" },
  "description": "…",
  "credit": { "author": "Rangoli Atlas", "license": "original", "sourceUrl": null },
  "addedOn": "2026-12-23"
}
```

### Example: colour rangoli photographed by an artist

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
  "artworkType": "photograph",
  "source": { "file": "rangolis/lotus-diya-rangoli.jpg" },
  "artwork": { "alt": "A pink lotus at the centre ringed by yellow petals, with four lit lamps around it" },
  "description": "A lotus in coloured powder with four lamps, for Diwali evenings.",
  "credit": { "author": "Artist name", "license": "CC-BY-4.0", "sourceUrl": "https://example.org/artist", "watermark": true },
  "addedOn": "2026-12-22"
}
```

## Images and watermarks

**Originals** live in `assets/source-images/{kolams,rangolis,festivals}/`,
named `<slug>.<ext>` (colourways `<slug>-<id>.<ext>`). Accepted: SVG, PNG,
JPEG, WebP, AVIF, TIFF, GIF. They are never modified and never public. Note
that if this repository is public, so are the originals in it.

**`npm run images`** (`scripts/process-images.mjs`, then the link previews)
makes, from each original:

| Output | Path | Size |
| --- | --- | --- |
| Main image | `public/images/<folder>/<slug>.webp` | 1600 px long side |
| Card thumbnail | `public/images/thumbnails/<slug>.webp` | 600 px |
| Print download | `public/images/<folder>/<slug>-print.png` (`.jpg` for opaque photos) | 2400 px |
| Colourway | `public/images/<folder>/<slug>-<id>.webp` | 1600 px |
| Link preview | `public/og/designs/<slug>.png` | 1200 × 630 |

Rasters are never enlarged; aspect ratio and transparency are kept. Only
these generated files may be referenced by pages.

**Watermark.** "RANGOLI ATLAS", small, bottom-right by default, at about
50–60% opacity in white or dark ink, whichever contrasts with the corner,
with a soft halo on busy backgrounds. It is drawn into the pixels. It is
added only to designs Rangoli Atlas owns (`author` "Rangoli Atlas",
`license` "original") or whose artist has said yes (`credit.watermark:
true`), and never to work under a no-derivatives licence. Third-party
designs keep their own credit and licence, unmarked. For detailed artwork,
set `source.watermark`: `position` `bottom-right` | `bottom-centre` |
`bottom-left`, `style` `text` | `outline` | `plate`. The mark deters casual
copying; it can be removed by anyone determined.

**Safety.** Outputs are recorded in `assets/image-manifest.json` with hashes
of the original, the settings and the output, so reruns are idempotent:
unchanged designs are skipped, and changed ones are rebuilt from the clean
original (never from a watermarked file: the pipeline refuses its own
outputs as sources). A public image edited by hand is reported, not
overwritten, unless you pass `--force`.

| Command | Does |
| --- | --- |
| `npm run images:process -- --dry-run` | Shows what would be written |
| `npm run images:process -- --only=slug-a,slug-b` | Just those designs |
| `npm run images:process -- --force` | Overwrites hand-edited outputs |
| `npm run images:process -- --prune` | Deletes outputs no design uses |

Missing and unreadable originals are listed and the rest still process; the
summary gives processed, skipped and failed counts and exits non-zero on any
failure.

**Checks** (`npm run validate`): every original exists; every public image
was generated, is current and unedited, and matches its declared size;
broken (unreadable) images; the same original used for two designs; and
near-duplicate pictures (the same pattern re-encoded, resized or recoloured
under a new name, found by comparing 96 × 96 greyscale fingerprints,
`scripts/images/fingerprint.mjs`). Crops and mirror images still need a
human eye. To show the same pattern in other colours, add a colourway.

**Guide images** (dot grids and steps) are instructional, stay unmarked, and
live in `public/artwork/guides/<slug>/`.

**Alt text** describes what is drawn ("White lines join neighbouring dots…"),
not "image of rangoli".

## Unverified artwork

Artwork whose rights are unknown is kept out of the site entirely: the file
in `assets/unverified/`, and an entry in `data/unverified.json`:

```json
[{ "file": "peacock-photo.jpg", "foundAt": "where it came from", "status": "unverified", "notes": "asked the artist on 2026-12-20" }]
```

The validator checks that every listed file exists and that no design uses
an unverified file. Once permission is confirmed, move the file to
`assets/source-images/`, add the design record with its credit and licence,
and delete the entry.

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

Optional `landing: { "collection": slug }` makes a collection the
occasion's only page (Margazhi → `30-days-of-margazhi-kolam`): no
`/occasions/<slug>` page is built, every link to the occasion goes to the
collection, and the old URL redirects there permanently. The build fails if
a design is tagged with the occasion but is missing from that collection.
See SEO.md, section 1.

## Search titles and descriptions (`seo`, optional)

Styles, occasions and collections can carry
`"seo": { "title": "…", "description": "…" }` to replace their generated
search title and description on page 1 of their listing. Titles: 70
characters or fewer, without "Rangoli Atlas" (the layout adds
" | Rangoli Atlas"). Descriptions: 160 or fewer. Describe only what the page
holds. Writing rules are in SEO.md, section 2.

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
  `palette`, `motif`, `region`, `occasionKind` (`festival`, `daily`…) or
  `arrangement` (`ner-pulli` or `idukku-pulli`, from `grid.type`) or
  `tag` (a design tag such as `urli`, `toran`, `flower-border`,
  `floating-flowers` or `wedding-entrance`) or `guide: true` (designs with a
  step-by-step guide in `guides.json`).
  Use `designs` (an ordered list of slugs) instead for a hand-picked set.
- Optional `about`: headed sections of plain paragraphs,
  `[{ "heading": "…", "body": ["…"] }]`, shown below the designs (page 1).
  For useful background, such as what Margazhi is and how to use the
  collection; keep cultural statements to what is widely documented.
- Optional `cover`: the slug of one of the collection's own designs, used as
  its picture on /categories (the build fails if it isn't in the collection).
- Optional `featured: true` shows the collection in "Across every style" on
  /categories (Festival, Geometric and mandala, Floral designs and decorations).
- Optional `subgroups`: a list of `{ "occasion": slug }`, `{ "category": slug }`
  or `{ "collection": slug }`, shown as "Inside this collection" with the
  number of this collection's designs in each. A part with no published
  designs yet (e.g. Ganesh Chaturthi) is listed as "Not in the atlas yet",
  without a link.
- Families: `kolam`, `rangoli` and `decoration` (urlis, torans, floating
  flowers). Pookalam is a rangoli style laid in petals.
- `{kind}` in the title becomes "Kolam", "Rangoli" or "Rangoli and Kolam",
  depending on the designs it actually holds.
- **Publishing rules** (`lib/catalogue.js`): a collection gets a page only
  with at least 3 designs, and only if its designs are not exactly the same
  as a style, occasion or earlier collection page. Otherwise it would be an
  empty or duplicate page. Until then it has no page, link or sitemap entry,
  and its URL is a 404. It appears automatically once enough distinct
  designs exist. Styles and occasions get a page once they have one design.

## Style pages

Each style page (`/categories/<slug>`) is built from the data: the style's
introduction and how-to from `categories.json`; a Featured row of its designs
marked `featured`; links to the collections that hold part of it (ner and
idukku pulli, mandalas, peacocks, lamps…), to its designs in Explore by
difficulty and by white or colour, and to its occasions; the full gallery;
and related styles, the same family first. Every count is counted, and links
with nothing behind them are left out.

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
- `hero.description` — hero text. `hero.descriptionWithoutSeries` is used
  instead when the seasonal series (`seasonal.collection`) isn't complete, so
  the page never promises 30 days that don't exist.
- `intro` — "A collection for everyone": `title` and `items`, each with
  `icon` (grid, levels, calendar, message, check, heart, search, download,
  share, phone), `title`, `text` and at most one target: `href` (a site
  path), `collection` (linked only if published), `series` (the item is
  dropped unless every day is published) or `contact: true` (linked to the
  About contact section only when `NEXT_PUBLIC_CONTACT_EMAIL` is set).
  `{count}` becomes the published total rounded down ("100+").
- `browse` — tiles in order. `{ "category": slug }`, `{ "collection": slug }`
  (optional `image`), or a custom tile with `title`, `summary`, `href` and
  `image`. Styles and collections without a page are skipped.
- `featured` — design slugs, in order (four fit one row on desktop).
- `occasions` — occasion slugs. Each tile uses its first design's artwork.
- `beginner` — heading, intro and steps. Designs are every `beginner` design.


## About page (`about.json`)

`title`, `tagline`, `intro` (paragraphs), `artwork` (design slugs: the
first is large), `features` (same item format as the homepage `intro`) and
`community` (`title`, `body` paragraphs). Validated at build time.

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

## Homepage (home.json)

- `beginner.designs`: 1 to 6 hand-picked slugs for "New to Kolam?". The build
  checks each is a **beginner kolam** (Pulli or Sikku), so the section never
  shows a rangoli under a kolam lesson. Cards say "Step-by-step guide" only
  when the design has one in `guides.json`, otherwise "Design inspiration".
- `guide`: the slug shown in the step-by-step highlight; it must have a guide.
- "Recently added" is computed from `addedOn`; nothing to edit.

## Day-by-day series (e.g. 30 Days of Margazhi)

A series is an ordinary collection in `collections.json` with a hand-picked
`designs` list **in day order** (day 1 first) and a `series` block. Designs
keep their own style, occasions and tags; nothing on the design records
changes. A design can be in any number of series and collections.

```json
{
  "slug": "30-days-of-margazhi-kolam",
  "name": "30 Days of Margazhi",
  "title": "30 Days of Margazhi Kolam",
  "tagline": "One month. Thirty designs. A beautiful tradition.",
  "description": "…", "intro": ["…"], "tips": ["…"],
  "cover": "forty-nine-dot-lattice",
  "series": {
    "unit": "Day",
    "length": 30,
    "chapters": [{ "from": 1, "to": 5, "title": "Simple pulli kolams", "description": "…" }],
    "seasons": [{ "name": "Margazhi", "start": "2026-12-16", "end": "2027-01-13" }]
  },
  "designs": ["day-1-slug", "day-2-slug", "…"]
}
```

- **Days** are positions in `designs`. If there are fewer designs than
  `length`, the missing days show as "Coming soon" (never as available).
- **Chapters** must cover days 1 to `length` without gaps or overlaps.
- **Seasons** are optional. While today's date (in the visitor's browser) is
  inside one, the landing page and homepage say "It's Margazhi. Today is day
  N: …". Outside them, nothing date-related is shown. **Add next year's
  dates each year**, from a Tamil calendar; nothing is guessed.
- The build fails on: a design listed twice, an unknown slug, more designs
  than days, chapter gaps, bad dates, or a cover outside the series.
- Design pages in a series show their day, a "Mark as completed" button, and
  previous/next links in series order (the last day links back to the
  series). Completion is stored in the visitor's browser only
  (`localStorage` key `rangoli-atlas:progress:v1`); viewing never marks a day.
- Homepage feature: `home.json` → `seasonal` (`collection`, `title`,
  `description`, `cta`).
