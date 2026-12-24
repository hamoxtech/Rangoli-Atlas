import Link from "next/link";
import FavouriteButton from "@/components/designs/FavouriteButton";
import CompletedToggle from "@/components/series/CompletedToggle";
import ArtworkImage from "@/components/ui/ArtworkImage";
import { formatDifficulty, formatGrid } from "@/lib/format";
import { designPath } from "@/lib/routes";

/**
 * One day of a series: day number over the artwork, then name, style,
 * difficulty, grid and guide availability, and a "Mark done" toggle.
 * The title link covers the card; the two buttons sit above it (z-10).
 */
export function SeriesCard({ series, dayLabel, design, eager = false }) {
  const { slug, title, categoryName, difficulty, dots, gridSize, artwork, hasGuide } = design;
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative">
        <ArtworkImage
          image={artwork}
          eager={eager}
          sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 50vw"
          className="transition-opacity group-hover:opacity-90"
        />
        <span className="absolute top-2 left-2 bg-paper px-2 py-0.5 font-display text-lg leading-snug text-maroon">
          {dayLabel}
        </span>
        <div className="absolute top-2 right-2 z-10">
          <FavouriteButton slug={slug} title={title} />
        </div>
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <h3 className="text-xl leading-tight">
          <Link
            href={designPath(slug)}
            className="after:absolute after:inset-0 group-hover:text-terracotta focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-terracotta"
          >
            <span className="sr-only">{dayLabel}: </span>
            {title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-ink-muted">
          {categoryName}
          <span aria-hidden="true"> · </span>
          {formatDifficulty(difficulty)}
        </p>
        <p className="text-sm text-ink-muted">{formatGrid(gridSize, dots)}</p>
        <p className={`mt-1 text-sm font-medium ${hasGuide ? "text-maroon" : "text-ink-muted"}`}>
          {hasGuide ? "Step-by-step guide" : "Design inspiration"}
        </p>
        <div className="mt-auto pt-3">
          <CompletedToggle series={series} slug={slug} title={title} dayLabel={dayLabel} />
        </div>
      </div>
    </article>
  );
}

/** A day with no published design yet: shown, but never as available. */
export function ComingSoonCard({ dayLabel }) {
  return (
    <div className="flex aspect-square flex-col items-center justify-center border border-dashed border-ink/25 text-center">
      <span className="font-display text-lg text-maroon">{dayLabel}</span>
      <span className="mt-1 text-sm text-ink-muted">Coming soon</span>
    </div>
  );
}
