import Link from "next/link";
import { ARTWORK_TYPES, DOT_ARRANGEMENTS, MOTIFS, REGIONS, SHAPES } from "@/constants/designs";
import { formatDifficulty, formatLoops } from "@/lib/format";

const labels = (ids = [], list) => ids.map((id) => list.find((item) => item.id === id)?.label ?? id).join(", ");

function Fact({ label, children }) {
  return (
    <div className="border-t border-rule py-3">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 text-ink">{children}</dd>
    </div>
  );
}

const linkClass = "underline decoration-rule underline-offset-4 hover:text-terracotta hover:decoration-terracotta";

/**
 * Category, difficulty, dots, grid, line and occasions, plus colours, shape,
 * motifs and region when the record has them. Nothing is shown for
 * information a record doesn't have, and nothing is estimated: drawing time
 * appears only when someone has actually timed the design.
 */
export default function DesignFacts({ design, category, occasions, collections = [], exploreLinks, arrangementHref = null }) {
  const { grid, drawingTime } = design;
  return (
    <dl className="grid grid-cols-2 gap-x-6">
      <Fact label="Style">
        <Link href={`/categories/${category.slug}`} className={linkClass}>{category.name}</Link>
      </Fact>
      <Fact label="Difficulty">
        {exploreLinks.difficulty ? (
          <Link href={exploreLinks.difficulty} className={linkClass}>{formatDifficulty(design.difficulty)}</Link>
        ) : (
          formatDifficulty(design.difficulty)
        )}
      </Fact>
      <Fact label="Dots">
        {grid ? (
          <>
            {grid.dots} dots
            {grid.size && (
              <span className="block text-sm text-ink-muted">
                {exploreLinks.dots ? (
                  <Link href={exploreLinks.dots} className={linkClass}>{grid.size} across</Link>
                ) : (
                  `${grid.size} across`
                )}{" "}
                at the widest
              </span>
            )}
          </>
        ) : (
          "Freehand, no dot grid"
        )}
      </Fact>
      {grid?.layout && <Fact label="Grid">{grid.layout}</Fact>}
      {DOT_ARRANGEMENTS[grid?.type] && (
        <Fact label="Dot arrangement">
          {arrangementHref ? (
            <Link href={arrangementHref} className={linkClass}>{DOT_ARRANGEMENTS[grid.type].label}</Link>
          ) : (
            DOT_ARRANGEMENTS[grid.type].label
          )}
          <span className="block text-sm text-ink-muted">{DOT_ARRANGEMENTS[grid.type].explanation}</span>
        </Fact>
      )}
      {design.loops && <Fact label="Line">{formatLoops(design.loops)}</Fact>}
      {design.shape && <Fact label="Shape">{labels([design.shape], SHAPES)}</Fact>}
      {design.motifs?.length > 0 && <Fact label={design.motifs.length > 1 ? "Motifs" : "Motif"}>{labels(design.motifs, MOTIFS)}</Fact>}
      {design.regions?.length > 0 && <Fact label="Tradition">{labels(design.regions, REGIONS)}</Fact>}
      {design.colours?.length > 0 && (
        <div className="col-span-2">
          <Fact label="Colours">
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
              {design.colours.map((colour) => (
                <li key={colour.hex + colour.name} className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="size-4 border border-ink/20" style={{ backgroundColor: colour.hex }} />
                  {colour.name}
                </li>
              ))}
            </ul>
          </Fact>
        </div>
      )}
      {design.artworkType && <Fact label="Artwork">{labels([design.artworkType], ARTWORK_TYPES)}</Fact>}
      {drawingTime && (
        <Fact label="Drawing time">
          About {drawingTime.minutes} minutes
          <span className="block text-sm text-ink-muted">Timed by {drawingTime.verifiedBy}</span>
        </Fact>
      )}
      {collections.length > 0 && (
        <div className="col-span-2">
          <Fact label="In collections">
            {collections.map((collection, index) => (
              <span key={collection.slug}>
                {index > 0 && ", "}
                <Link href={`/collections/${collection.slug}`} className={linkClass}>{collection.name}</Link>
              </span>
            ))}
          </Fact>
        </div>
      )}
      {occasions.length > 0 && (
        <div className="col-span-2">
          <Fact label={occasions.length > 1 ? "Occasions" : "Occasion"}>
            {occasions.map((occasion, index) => (
              <span key={occasion.slug}>
                {index > 0 && ", "}
                <Link href={`/occasions/${occasion.slug}`} className={linkClass}>{occasion.name}</Link>
              </span>
            ))}
          </Fact>
        </div>
      )}
    </dl>
  );
}
