import Link from "next/link";
import FavouriteButton from "@/components/designs/FavouriteButton";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Icon from "@/components/ui/Icon";
import { formatDifficulty, formatDots } from "@/lib/format";

/**
 * Preview card for one design. The title link stretches over the whole card
 * so the artwork is one big touch target; the save button sits above it.
 * Props only (no data imports) so it renders in server and client lists.
 */
export default function DesignCard({ design, sizes = "(min-width: 1024px) 25vw, 50vw", headingLevel = 3 }) {
  const { slug, title, difficulty, dots, artwork } = design;
  const Heading = `h${headingLevel}`;

  return (
    <article className="group relative flex h-full flex-col">
      <ArtworkImage image={artwork} sizes={sizes} className="transition-opacity group-hover:opacity-90" />
      <div className="absolute top-2 right-2 z-10">
        <FavouriteButton slug={slug} title={title} />
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <Heading className="text-xl leading-tight sm:text-[1.4rem]">
          <Link href={`/designs/${slug}`} className="after:absolute after:inset-0 group-hover:text-terracotta">
            {title}
          </Link>
        </Heading>
        <p className="mt-1 text-sm text-ink-muted">
          {formatDifficulty(difficulty)}
          <span aria-hidden="true"> · </span>
          {formatDots(dots)}
        </p>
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
