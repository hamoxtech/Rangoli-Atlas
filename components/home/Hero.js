import Link from "next/link";
import Icon from "@/components/ui/Icon";
import ButtonLink from "@/components/ui/ButtonLink";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Container from "@/components/ui/Container";
import { formatDots, formatLoops } from "@/lib/format";
import { SITE } from "@/constants/site";
import { designPath } from "@/lib/routes";

export default function Hero({ design, categoryName, designCount }) {
  return (
    <section aria-labelledby="hero-heading" className="border-b border-rule">
      <Container className="grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-12 lg:gap-14 lg:py-20">
        <div className="lg:col-span-6">
          <p className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
            {SITE.tagline}
          </p>
          <h1 id="hero-heading" className="mt-4 text-[2.9rem] leading-[0.98] sm:text-6xl lg:text-[4.6rem]">
            A curated <em className="text-terracotta not-italic">atlas</em> of Rangoli and Kolam.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-muted">
            Discover traditional and contemporary designs, learn the patterns behind them and
            download them free for inspiration and practice. No account needed.
          </p>
          {/* A plain GET form: works before JavaScript loads; Explore reads ?q=. */}
          <form action="/designs" method="get" role="search" className="mt-8 flex max-w-lg border border-ink/25 bg-paper-raised focus-within:border-terracotta">
            <label htmlFor="hero-search" className="sr-only">
              Search designs
            </label>
            <input
              id="hero-search"
              type="search"
              name="q"
              placeholder="Try peacock, Pongal or 9 dots"
              className="min-h-12 min-w-0 flex-1 bg-transparent px-4 text-base placeholder:text-ink-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-terracotta"
            />
            <button type="submit" className="inline-flex min-h-12 items-center gap-2 px-4 font-semibold text-terracotta hover:text-maroon">
              <Icon name="search" className="size-5" />
              <span className="sr-only sm:not-sr-only">Search</span>
            </button>
          </form>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/designs">Explore Designs</ButtonLink>
            <ButtonLink href="/categories" variant="secondary">
              Browse styles
            </ButtonLink>
          </div>
          <p className="mt-6 text-sm text-ink-muted">
            {designCount} designs so far, each free to download. The atlas grows as artists share their
            work.
          </p>
        </div>

        <figure className="lg:col-span-6">
          <Link
            href={designPath(design.slug)}
            className="block border border-rule bg-paper-raised p-3 transition-colors hover:border-ink/30 sm:p-4"
          >
            <ArtworkImage image={design.artwork} preload sizes="(min-width: 1024px) 45vw, 100vw" />
          </Link>
          <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
            <Link href={designPath(design.slug)} className="font-display text-xl hover:text-terracotta">
              {design.title}
            </Link>
            <span className="text-ink-muted">
              {categoryName} · {formatDots(design.grid?.dots)} · {formatLoops(design.loops)}
            </span>
          </figcaption>
        </figure>
      </Container>
    </section>
  );
}
