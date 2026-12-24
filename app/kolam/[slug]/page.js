import { notFound } from "next/navigation";
import ArtworkViewer from "@/components/design-detail/ArtworkViewer";
import DesignFacts from "@/components/design-detail/DesignFacts";
import DrawingGuide from "@/components/design-detail/DrawingGuide";
import DesignGrid from "@/components/designs/DesignGrid";
import FavouriteButton from "@/components/designs/FavouriteButton";
import ShareButton from "@/components/designs/ShareButton";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import DesignSeriesPanel, { SeriesEyebrow } from "@/components/series/DesignSeriesPanel";
import { BUTTON_BASE, BUTTON_VARIANTS } from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import JsonLd from "@/components/ui/JsonLd";
import SectionHeading from "@/components/ui/SectionHeading";
import { DOT_ARRANGEMENTS, LICENSES } from "@/constants/designs";
import {
  getSeriesForDesign,
  getCategory,
  getDesign,
  getCollectionsForDesign,
  getDesignGuide,
  getDesigns,
  getExploreLinks,
  getOccasion,
  occasionHref,
  getRelatedDesigns,
  toDesignSummary,
} from "@/lib/data";
import { formatDifficulty } from "@/lib/format";
import { absoluteUrl, breadcrumbJsonLd, creatorJsonLd, designShareImage, pageMetadata } from "@/lib/metadata";
import { designPath } from "@/lib/routes";
import { SITE } from "@/constants/site";
import { downloadFor, imageFormat, watermarkPolicy } from "@/lib/artwork";
import { designDescription, designTitle } from "@/lib/seo";

/** Every design in data/designs.json is prerendered; other slugs 404. */
export function generateStaticParams() {
  return getDesigns().map((design) => ({ slug: design.slug }));
}

async function loadDesign(params) {
  const design = getDesign((await params).slug);
  if (!design) notFound();
  const category = getCategory(design.category);
  const seriesPlaces = getSeriesForDesign(design.slug).map(({ collection, day }) => ({ unit: collection.series.unit, day, name: collection.name }));
  return {
    design,
    category,
    description: designDescription(design, category.name, formatDifficulty(design.difficulty), seriesPlaces),
  };
}

export async function generateMetadata({ params }) {
  const { design, category, description } = await loadDesign(params);
  return pageMetadata({
    title: designTitle(design, category.name),
    description,
    path: designPath(design.slug),
    image: designShareImage(design),
    type: "article",
  });
}

const absolute = absoluteUrl;

/** Breadcrumbs + image licence details, for search results and image search. */
function structuredData({ design, category, crumbs, description }) {
  const license = LICENSES[design.credit.license];
  return {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbJsonLd(crumbs),
      {
        "@type": "ImageObject",
        "@id": `${absolute(designPath(design.slug))}#artwork`,
        name: design.title,
        description,
        caption: design.artwork.alt,
        contentUrl: absolute(design.artwork.src),
        thumbnailUrl: absolute(designShareImage(design).url),
        encodingFormat: imageFormat(design.artwork.src).mime,
        width: design.artwork.width,
        height: design.artwork.height,
        genre: category.name,
        keywords: [category.name, ...(category.aliases ?? []), ...(design.tags ?? [])].join(", "),
        creator: creatorJsonLd(design.credit.author),
        creditText: design.credit.author,
        datePublished: design.addedOn,
        ...(license?.url && { license: license.url, acquireLicensePage: absolute("/about") }),
      },
    ],
  };
}

export default async function DesignPage({ params }) {
  const { design, category, description } = await loadDesign(params);
  const occasions = design.occasions.map((slug) => ({ ...getOccasion(slug), href: occasionHref(slug) }));
  const guide = getDesignGuide(design.slug);
  const related = getRelatedDesigns(design, 4).map(toDesignSummary);
  const series = getSeriesForDesign(design.slug).map((membership) => ({ ...membership, slug: design.slug, title: design.title }));
  const path = designPath(design.slug);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Explore", href: "/designs" },
    { label: category.name, href: `/categories/${category.slug}` },
    { label: design.title, href: path },
  ];
  const license = LICENSES[design.credit.license];
  const download = downloadFor(design);

  return (
    <>
      <JsonLd
        data={structuredData({
          design,
          category,
          crumbs,
          description,
        })}
      />

      <Container className="pt-5 pb-12 sm:pt-8 lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:pb-16">
        <header className="lg:col-span-5 lg:col-start-8 lg:row-start-1">
          <Breadcrumbs items={crumbs} />
          {series.map((membership) => (
            <SeriesEyebrow key={membership.collection.slug} membership={membership} />
          ))}
          <h1 className="mt-3 text-[2.5rem] leading-[1.05] text-balance sm:text-5xl">{design.title}</h1>
        </header>

        {/* The artwork sits right under the title on phones (people often
            arrive from image search) and in a sticky column on desktop. */}
        <div className="mt-6 lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <div className="border border-rule bg-paper-raised p-2 sm:p-4 lg:sticky lg:top-24">
            <ArtworkViewer image={design.artwork} title={design.title}>
              <ArtworkImage image={design.artwork} fit="contain" preload sizes="(min-width: 1024px) 55vw, 100vw" />
            </ArtworkViewer>
          </div>
        </div>

        <div className="mt-6 lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:mt-3">
          {/* After the artwork on phones, under the title on desktop. */}
          <p className="mb-6 text-lg leading-relaxed text-ink-muted">{design.description}</p>
          <div className="grid grid-cols-2 gap-3">
            <a
              href={download.src}
              download={download.filename}
              data-track="download_artwork"
              data-track-design={design.slug}
              className={`${BUTTON_BASE} ${BUTTON_VARIANTS.primary} col-span-2`}
            >
              <Icon name="download" />
              {download.label}
            </a>
            <FavouriteButton slug={design.slug} title={design.title} variant="labelled" />
            <ShareButton title={design.title} path={path} />
          </div>
          <p className="mt-3 text-sm text-ink-muted">{download.note}</p>

          <div className="mt-8">
            <DesignFacts
              design={design}
              category={category}
              occasions={occasions}
              collections={getCollectionsForDesign(design.slug)}
              exploreLinks={getExploreLinks(design)}
              arrangementHref={
                getCollectionsForDesign(design.slug).find((item) => item.slug === DOT_ARRANGEMENTS[design.grid?.type]?.id)?.href ?? null
              }
            />
          </div>

          {guide && (
            <a href="#draw-heading" className="mt-6 inline-flex min-h-11 items-center gap-2 font-medium text-terracotta underline-offset-4 hover:underline">
              See the dot grid and step-by-step guide
              <Icon name="arrowRight" className="size-4" />
            </a>
          )}

          {series.map((membership) => (
            <DesignSeriesPanel key={membership.collection.slug} membership={membership} />
          ))}

          <p className="mt-6 border-t border-rule pt-4 text-sm leading-relaxed text-ink-muted">
            By {design.credit.author} ·{" "}
            {license.url ? (
              <a href={license.url} rel="license" className="underline underline-offset-4">{license.label}</a>
            ) : (
              license.label
            )}
            {design.credit.note && <><br />{design.credit.note}.</>}
            {/* Someone else's work carrying our mark: say whose it is. */}
            {watermarkPolicy(design).apply && !watermarkPolicy(design).owned && (
              <><br />The {SITE.name} mark was added with {design.credit.author}’s permission; the design is theirs.</>
            )}
            {design.credit.sourceUrl && (
              <> · <a href={design.credit.sourceUrl} className="underline underline-offset-4">Source</a></>
            )}
          </p>
        </div>
      </Container>

      {design.variants?.length > 0 && (
        <section aria-labelledby="colourways-heading" className="border-t border-rule py-12">
          <Container>
            <h2 id="colourways-heading" className="text-3xl">Other colourways</h2>
            <p className="mt-2 max-w-2xl text-ink-muted">The same design in a different set of colours.</p>
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {design.variants.map((variant) => (
                <li key={variant.id}>
                  <figure>
                    <ArtworkImage
                      image={{ ...variant.image, alt: `${design.artwork.alt}, in ${variant.label.toLowerCase()}` }}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      fit="contain"
                    />
                    <figcaption className="mt-3">
                      <span className="font-medium text-ink">{variant.label}</span>
                      {variant.colours?.length > 0 && (
                        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-muted">
                          {variant.colours.map((colour) => (
                            <li key={colour.hex + colour.name} className="inline-flex items-center gap-1.5">
                              <span aria-hidden="true" className="size-3 border border-ink/20" style={{ backgroundColor: colour.hex }} />
                              {colour.name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {guide ? (
        <DrawingGuide guide={guide} title={design.title} dots={design.grid.dots} />
      ) : (
        category.howTo?.length > 0 && (
          <section aria-labelledby="how-heading" className="border-t border-rule bg-paper-raised py-12">
            <Container className="max-w-3xl">
              <h2 id="how-heading" className="text-3xl">How to draw a {category.name.toLowerCase()}</h2>
              <p className="mt-2 text-ink-muted">
                We haven&rsquo;t documented step-by-step instructions for this design yet. These are general tips for
                the style.
              </p>
              <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-ink-muted marker:text-terracotta">
                {category.howTo.map((step) => <li key={step}>{step}</li>)}
              </ol>
            </Container>
          </section>
        )
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="border-t border-rule py-12 sm:py-14">
          <Container>
            <SectionHeading
              id="related-heading"
              eyebrow="Keep drawing"
              title="More designs like this"
              action={{ href: "/designs", label: "Explore all" }}
            />
            <DesignGrid designs={related} columns={4} />
          </Container>
        </section>
      )}
    </>
  );
}
