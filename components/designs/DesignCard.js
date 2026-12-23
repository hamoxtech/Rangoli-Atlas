import Link from "next/link";
import FavouriteButton from "@/components/designs/FavouriteButton";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Icon from "@/components/ui/Icon";
import { formatDifficulty, formatGrid } from "@/lib/format";
import { designPath } from "@/lib/routes";

/**
 * Preview card for one design.
 *
 * The whole card navigates: the title link's ::after stretches over the
 * card. The save button is a sibling positioned above that overlay (z-10),
 * not a child of the link, so tapping it never triggers navigation.
 * Props only (no data imports) so it renders in server and client lists.
 */
export default function DesignCard({
  design,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  eager = false,
  headingLevel = 3,
  showGuide = false,
}) {
  const { slug, title, categoryName, difficulty, dots, gridSize, artwork, hasGuide } = design;
  const Heading = `h${headingLevel}`;

  return (
    <article className="group relative flex h-full flex-col">
      <ArtworkImage
        image={artwork}
        sizes={sizes}
        eager={eager}
        className="transition-opacity group-hover:opacity-90"
      />
      <div className="absolute top-2 right-2 z-10">
        <FavouriteButton slug={slug} title={title} />
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <Heading className="text-xl leading-tight sm:text-[1.4rem]">
          <Link
            href={designPath(slug)}
            className="after:absolute after:inset-0 group-hover:text-terracotta focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-terracotta"
          >
            {title}
          </Link>
        </Heading>
        <p className="mt-1 text-sm text-ink-muted">
          {categoryName}
          <span aria-hidden="true"> · </span>
          {formatDifficulty(difficulty)}
        </p>
        <p className="text-sm text-ink-muted">{formatGrid(gridSize, dots)}</p>
        {showGuide && (
          <p className={`mt-1 text-sm font-medium ${hasGuide ? "text-maroon" : "text-ink-muted"}`}>
            {hasGuide ? "Step-by-step guide" : "Design inspiration"}
          </p>
        )}
        <span
          aria-hidden="true"
          className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-semibold text-terracotta"
        >
          View design
          <Icon name="arrowRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </article>
  );
}
