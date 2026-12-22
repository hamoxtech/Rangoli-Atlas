import Link from "next/link";
import { notFound } from "next/navigation";
import DesignGrid from "@/components/designs/DesignGrid";
import FavouriteButton from "@/components/designs/FavouriteButton";
import ShareButton from "@/components/designs/ShareButton";
import ArtworkImage from "@/components/ui/ArtworkImage";
import { BUTTON_BASE, BUTTON_VARIANTS } from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import SectionHeading from "@/components/ui/SectionHeading";
import { getCategory, getDesign, getDesigns, getOccasion, getRelatedDesigns, toDesignSummary } from "@/lib/data";
import { formatDifficulty, formatDots, formatLoops } from "@/lib/format";

const LICENCE_LABELS = {
  original: "Original work for Dot & Lines",
  "CC0-1.0": "CC0 1.0 (public domain)",
  "CC-BY-4.0": "CC BY 4.0",
  "CC-BY-SA-4.0": "CC BY-SA 4.0",
};

export function generateStaticParams() {
  return getDesigns().map((design) => ({ slug: design.slug }));
}

export async function generateMetadata({ params }) {
  const design = getDesign((await params).slug);
  if (!design) return {};
  return {
    title: design.title,
    description: design.description,
    openGraph: { images: [{ url: design.artwork.src, width: design.artwork.width, height: design.artwork.height }] },
  };
}

function Fact({ label, children }) {
  return (
    <div className="border-t border-rule py-3">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 text-ink">{children}</dd>
    </div>
  );
}

export default async function DesignPage({ params }) {
  const design = getDesign((await params).slug);
  if (!design) notFound();

  const category = getCategory(design.category);
  const occasions = design.occasions.map(getOccasion);
  const related = getRelatedDesigns(design).map(toDesignSummary);
  const path = `/designs/${design.slug}`;

  return (
    <>
      <Container className="grid gap-10 py-8 sm:py-12 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <div className="border border-rule bg-paper-raised p-3 sm:p-4">
            <ArtworkImage image={design.artwork} preload sizes="(min-width: 1024px) 55vw, 100vw" />
          </div>
        </div>

        <div className="lg:col-span-5">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
            <Link href="/designs" className="hover:text-terracotta">Explore</Link>
            <span aria-hidden="true"> / </span>
            <Link href={`/categories/${category.slug}`} className="hover:text-terracotta">{category.name}</Link>
          </nav>
          <h1 className="mt-3 text-4xl leading-[1.05] sm:text-5xl">{design.title}</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-muted">{design.description}</p>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <a href={design.artwork.src} download={`${design.slug}.svg`} className={`${BUTTON_BASE} ${BUTTON_VARIANTS.primary} col-span-2`}>
              <Icon name="download" />
              Download SVG
            </a>
            <FavouriteButton slug={design.slug} title={design.title} variant="labelled" />
            <ShareButton title={design.title} path={path} />
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-x-6">
            <Fact label="Style">{category.name}</Fact>
            <Fact label="Difficulty">{formatDifficulty(design.difficulty)}</Fact>
            <Fact label="Dots">{formatDots(design.grid?.dots)}</Fact>
            {design.grid?.layout && <Fact label="Grid">{design.grid.layout}</Fact>}
            {design.loops && <Fact label="Line">{formatLoops(design.loops)}</Fact>}
            {occasions.length > 0 && (
              <Fact label="Good for">
                {occasions.map((occasion, index) => (
                  <span key={occasion.slug}>
                    {index > 0 && ", "}
                    <Link href={`/occasions/${occasion.slug}`} className="underline decoration-rule underline-offset-4 hover:text-terracotta">
                      {occasion.name}
                    </Link>
                  </span>
                ))}
              </Fact>
            )}
          </dl>

          {category.howTo?.length > 0 && (
            <section aria-labelledby="how-heading" className="mt-10">
              <h2 id="how-heading" className="text-2xl">How to draw a {category.name.toLowerCase()}</h2>
              <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-ink-muted marker:text-terracotta">
                {category.howTo.map((step) => <li key={step}>{step}</li>)}
              </ol>
            </section>
          )}

          <p className="mt-10 border-t border-rule pt-4 text-sm leading-relaxed text-ink-muted">
            By {design.credit.author} · {LICENCE_LABELS[design.credit.license]}
            {design.credit.note && <><br />{design.credit.note}.</>}
            {design.credit.sourceUrl && (
              <> · <a href={design.credit.sourceUrl} className="underline underline-offset-4">Source</a></>
            )}
          </p>
        </div>
      </Container>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="border-t border-rule py-14">
          <Container>
            <SectionHeading id="related-heading" eyebrow="Keep drawing" title="More designs like this" action={{ href: "/designs", label: "Explore all" }} />
            <DesignGrid designs={related} columns={3} />
          </Container>
        </section>
      )}
    </>
  );
}
