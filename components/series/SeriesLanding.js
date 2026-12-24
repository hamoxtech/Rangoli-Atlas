import Link from "next/link";
import SeasonToday from "@/components/series/SeasonToday";
import SeriesProgress from "@/components/series/SeriesProgress";
import { ComingSoonCard, SeriesCard } from "@/components/series/SeriesCard";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import LinkList from "@/components/ui/LinkList";
import ProseSections from "@/components/ui/ProseSections";
import { formatSeriesDay, getSeriesChapters, linksWithin, otherListings, toDesignSummary } from "@/lib/data";
import { designPath } from "@/lib/routes";

/**
 * Landing page for a day-by-day series (a collection with "series" in
 * collections.json): hero, progress, then each themed run of days in order.
 * Works year-round; the only date-aware part is SeasonToday, which runs in
 * the browser and shows nothing outside the listed seasons.
 */
export default function SeriesLanding({ collection, crumbs }) {
  const { series } = collection;
  const chapters = getSeriesChapters(collection);
  const label = (day) => formatSeriesDay(series.unit, day);
  const cover = collection.designs.find((design) => design.slug === collection.cover) ?? collection.designs[0];
  const coverDay = collection.designs.indexOf(cover) + 1;
  const days = collection.designs.map((design, index) => ({ day: index + 1, slug: design.slug, title: design.title }));
  const pad = (n) => String(n).padStart(2, "0");
  const [lead, ...more] = collection.intro;

  return (
    <>
      <header className="border-b border-rule">
        <Container className="grid items-center gap-10 py-8 sm:py-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <Breadcrumbs items={crumbs} className="mb-6" />
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
              Seasonal collection
            </p>
            <h1 className="mt-3 text-[2.75rem] leading-[1.02] sm:text-6xl">{collection.name}</h1>
            {collection.tagline && <p className="mt-3 font-display text-2xl text-terracotta">{collection.tagline}</p>}
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">{lead}</p>
            {more.map((paragraph) => (
              <p key={paragraph.slice(0, 32)} className="mt-3 max-w-xl leading-relaxed text-ink-muted">
                {paragraph}
              </p>
            ))}
            {/* Room for the in-season line, so it never pushes the button down. */}
            <div className="mt-5 min-h-7">
            <SeasonToday
              seasons={series.seasons}
              days={days}
              unit={series.unit}
              collectionHref={`/collections/${collection.slug}`}
              className="border-l-2 border-mustard pl-3"
            />
            </div>
            <ButtonLink href="#days" className="mt-4">
              Explore the Collection
            </ButtonLink>
          </div>
          <figure className="lg:col-span-6">
            <Link href={designPath(cover.slug)} className="block border border-rule bg-paper-raised p-3 transition-colors hover:border-ink/30 sm:p-4">
              <ArtworkImage image={cover.artwork} preload sizes="(min-width: 1024px) 45vw, 100vw" />
            </Link>
            <figcaption className="mt-3 text-sm text-ink-muted">
              {label(coverDay)} ·{" "}
              <Link href={designPath(cover.slug)} className="font-display text-lg text-ink hover:text-terracotta">
                {cover.title}
              </Link>
            </figcaption>
          </figure>
        </Container>
      </header>

      <Container className="py-12 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <SeriesProgress series={collection.slug} slugs={collection.designs.map((design) => design.slug)} />
          </div>
          <nav aria-labelledby="chapters-heading" className="lg:col-span-7">
            <h2 id="chapters-heading" className="eyebrow">
              Jump to
            </h2>
            <ul className="mt-3 grid sm:grid-cols-2 sm:gap-x-8">
              {chapters.map((chapter) => (
                <li key={chapter.from}>
                  <a href={`#days-${pad(chapter.from)}`} className="flex min-h-11 items-baseline gap-3 border-b border-rule pt-2 hover:text-terracotta">
                    <span className="w-14 shrink-0 text-sm text-ink-muted">
                      {pad(chapter.from)}–{pad(chapter.to)}
                    </span>
                    {chapter.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div id="days" className="mt-14 scroll-mt-24 space-y-14 sm:mt-16">
          {chapters.map((chapter, index) => (
            <section key={chapter.from} aria-labelledby={`chapter-${chapter.from}`} id={`days-${pad(chapter.from)}`} className="scroll-mt-24">
              <p className="eyebrow">
                {series.unit}s {pad(chapter.from)}–{pad(chapter.to)}
              </p>
              <h2 id={`chapter-${chapter.from}`} className="mt-1 text-3xl">
                {chapter.title}
              </h2>
              {chapter.description && <p className="mt-2 text-ink-muted">{chapter.description}</p>}
              <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
                {chapter.days.map(({ day, design }) => (
                  <li key={day}>
                    {design ? (
                      <SeriesCard series={collection.slug} dayLabel={label(day)} design={toDesignSummary(design)} eager={index === 0 && day - chapter.from < 2} />
                    ) : (
                      <ComingSoonCard dayLabel={label(day)} />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {collection.about?.length > 0 && (
          <div className="mt-16 border-t border-rule pt-12">
            <ProseSections sections={collection.about} />
          </div>
        )}

        <div className="mt-16 grid gap-10 border-t border-rule pt-12 lg:grid-cols-12 lg:gap-14">
          {collection.tips?.length > 0 && (
            <section aria-labelledby="tips-heading" className="lg:col-span-5">
              <h2 id="tips-heading" className="eyebrow">
                Tips
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink-muted marker:text-terracotta">
                {collection.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </section>
          )}
          <div className="space-y-10 lg:col-span-7">
            <LinkList id="style-links" title="Styles in this collection" links={linksWithin(collection.designs).styles} />
            <LinkList id="collection-links" title="Other collections" links={otherListings("collections", collection.slug)} />
          </div>
        </div>
      </Container>
    </>
  );
}
