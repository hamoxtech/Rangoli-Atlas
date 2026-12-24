import Link from "next/link";
import SeasonToday from "@/components/series/SeasonToday";
import ArtworkImage from "@/components/ui/ArtworkImage";
import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";

/**
 * A compact feature for a seasonal series (data/home.json "seasonal"). It
 * reads as a year-round collection; during the season listed in the data,
 * the eyebrow line becomes "It's Margazhi. Today is day N", in the browser.
 */
export default function SeasonalCollection({ title, description, cta, collection }) {
  const href = `/collections/${collection.slug}`;
  const cover = collection.designs.find((design) => design.slug === collection.cover) ?? collection.designs[0];
  const days = collection.designs.map((design, index) => ({ day: index + 1, slug: design.slug, title: design.title }));
  const eyebrow = (
    <p className="eyebrow flex items-center gap-2">
      <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
      Seasonal collection · {collection.count} designs
    </p>
  );

  return (
    <section aria-labelledby="seasonal-heading" className="border-t border-rule py-14 sm:py-20">
      <Container className="grid items-center gap-8 sm:grid-cols-12 lg:gap-14">
        <Link href={href} className="block border border-rule bg-paper-raised p-3 transition-colors hover:border-ink/30 sm:col-span-5 lg:col-span-4" tabIndex={-1} aria-hidden="true">
          <ArtworkImage image={cover.artwork} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 40vw, 100vw" />
        </Link>
        <div className="sm:col-span-7 lg:col-span-7 lg:col-start-6">
          <SeasonToday
            seasons={collection.series.seasons}
            days={days}
            unit={collection.series.unit}
            collectionHref={href}
            fallback={eyebrow}
            className="text-sm"
          />
          <h2 id="seasonal-heading" className="mt-3 text-3xl leading-tight sm:text-4xl">
            {title}
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-muted">{description}</p>
          <ButtonLink href={href} className="mt-7">
            {cta}
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
