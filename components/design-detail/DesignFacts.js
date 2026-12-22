import Link from "next/link";
import { formatDifficulty, formatLoops } from "@/lib/format";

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
 * Category, difficulty, dots, grid, line and occasions. Drawing time is
 * shown only when someone has actually timed the design (drawingTime in
 * data/designs.json); it is never estimated.
 */
export default function DesignFacts({ design, category, occasions, exploreLinks }) {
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
      {design.loops && <Fact label="Line">{formatLoops(design.loops)}</Fact>}
      {drawingTime && (
        <Fact label="Drawing time">
          About {drawingTime.minutes} minutes
          <span className="block text-sm text-ink-muted">Timed by {drawingTime.verifiedBy}</span>
        </Fact>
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
