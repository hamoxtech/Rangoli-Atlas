import { notFound } from "next/navigation";
import ArtworkViewer from "@/components/design-detail/ArtworkViewer";
import DesignFacts from "@/components/design-detail/DesignFacts";
import DrawingGuide from "@/components/design-detail/DrawingGuide";
import DesignGrid from "@/components/designs/DesignGrid";
import FavouriteButton from "@/components/designs/FavouriteButton";
import ShareButton from "@/components/designs/ShareButton";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import { BUTTON_BASE, BUTTON_VARIANTS } from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import JsonLd from "@/components/ui/JsonLd";
import SectionHeading from "@/components/ui/SectionHeading";
import { LICENSES } from "@/constants/designs";
import { SITE } from "@/constants/site";
import {
  getCategory,
  getDesign,
  getDesignGuide,
  getDesigns,
  getExploreLinks,
  getOccasion,
  getRelatedDesigns,
  toDesignSummary,
} from "@/lib/data";
import { formatDifficulty } from "@/lib/format";
import { designPath, designShareImagePath } from "@/lib/routes";
import { designDescription, designTitle } from "@/lib/seo";

/** Every design in data/designs.json is prerendered; other slugs 404. */
export function generateStaticParams() {
  return getDesigns().map((design) => ({ slug: design.slug }));
}

async function loadDesign(params) {
  const design = getDesign((await params).slug);
  if (!design) notFound();
  return { design, category: getCategory(design.category) };
}

export async function generateMetadata({ params }) {
  const { design, category } = await loadDesign(params);
  const title = designTitle(design, category.name);
  const description = designDescription(design, category.name, formatDifficulty(design.difficulty));
  const path = designPath(design.slug);
  const images = [
    { url: designShareImagePath(design.slug), width: 1200, height: 630, alt: design.artwork.alt, type: "image/png" },
  ];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "article", siteName: SITE.name, locale: SITE.locale, url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

const absolute = (path) => new URL(path, SITE.url).toString();

/** Breadcrumbs + image licence details, for search results and image search. */
function structuredData({ design, category, crumbs, description }) {
  const license = LICENSES[design.credit.license];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.label,
          item: absolute(crumb.href),
        })),
      },
      {
        "@type": "ImageObject",
        "@id": `${absolute(designPath(design.slug))}#artwork`,
        name: design.title,
        description,
        caption: design.artwork.alt,
        contentUrl: absolute(design.artwork.src),
        thumbnailUrl: absolute(designShareImagePath(design.slug)),
        encodingFormat: "image/svg+xml",
        width: design.artwork.width,
        height: design.artwork.height,
        genre: category.name,
        keywords: [category.name, ...(category.aliases ?? []), ...(design.tags ?? [])].join(", "),
        creator: { "@type": "Organization", name: design.credit.author },
        creditText: design.credit.author,
        datePublished: design.addedOn,
        ...(license?.url && { license: license.url, acquireLicensePage: absolute("/about") }),
      },
    ],
  };
}

export default async function DesignPage({ params }) {
  const { design, category } = await loadDesign(params);
  const occasions = design.occasions.map(getOccasion);
  const guide = getDesignGuide(design.slug);
  const related = getRelatedDesigns(design, 4).map(toDesignSummary);
  const path = designPath(design.slug);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Explore", href: "/designs" },
    { label: category.name, href: `/categories/${category.slug}` },
    { label: design.title, href: path },
  ];
  const license = LICENSES[design.credit.license];

  return (
    <>
      <JsonLd
        data={structuredData({
          design,
          category,
          crumbs,
          description: designDescription(design, category.name, formatDifficulty(design.difficulty)),
        })}
      />

      <Container className="pt-5 pb-12 sm:pt-8 lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:pb-16">
        <header className="lg:col-span-5 lg:col-start-8 lg:row-start-1">
          <Breadcrumbs items={crumbs} />
          <h1 className="mt-3 text-[2.5rem] leading-[1.05] text-balance sm:text-5xl">{design.title}</h1>
          <p className="mt-3 text-lg leading-relaxed text-ink-muted">{design.description}</p>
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

        <div className="mt-6 lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:mt-8">
          <div className="grid grid-cols-2 gap-3">
            <a
              href={design.artwork.src}
              download={`${design.slug}.svg`}
              className={`${BUTTON_BASE} ${BUTTON_VARIANTS.primary} col-span-2`}
            >
              <Icon name="download" />
              Download SVG
            </a>
            <FavouriteButton slug={design.slug} title={design.title} variant="labelled" />
            <ShareButton title={design.title} path={path} />
          </div>
          <p className="mt-3 text-sm text-ink-muted">Free to download. SVG files print sharp at any size.</p>

          <div className="mt-8">
            <DesignFacts design={design} category={category} occasions={occasions} exploreLinks={getExploreLinks(design)} />
          </div>

          {guide && (
            <a href="#draw-heading" className="mt-6 inline-flex min-h-11 items-center gap-2 font-medium text-terracotta underline-offset-4 hover:underline">
              See the dot grid and step-by-step guide
              <Icon name="arrowRight" className="size-4" />
            </a>
          )}

          <p className="mt-6 border-t border-rule pt-4 text-sm leading-relaxed text-ink-muted">
            By {design.credit.author} ·{" "}
            {license.url ? (
              <a href={license.url} rel="license" className="underline underline-offset-4">{license.label}</a>
            ) : (
              license.label
            )}
            {design.credit.note && <><br />{design.credit.note}.</>}
            {design.credit.sourceUrl && (
              <> · <a href={design.credit.sourceUrl} className="underline underline-offset-4">Source</a></>
            )}
          </p>
        </div>
      </Container>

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
