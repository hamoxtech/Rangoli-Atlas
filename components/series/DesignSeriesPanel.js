import Link from "next/link";
import CompletedToggle from "@/components/series/CompletedToggle";
import Icon from "@/components/ui/Icon";
import { formatSeriesDay } from "@/lib/data";
import { designPath } from "@/lib/routes";

/** "Day 07 · 30 Days of Margazhi" above a design's title. */
export function SeriesEyebrow({ membership }) {
  const { collection, day } = membership;
  return (
    <p className="mt-4 text-sm">
      <Link href={`/collections/${collection.slug}`} className="eyebrow inline-flex min-h-10 items-center gap-2 hover:text-terracotta">
        <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
        {formatSeriesDay(collection.series.unit, day)} · {collection.name}
      </Link>
    </p>
  );
}

/**
 * A design's place in a series: mark it completed, and step to the previous
 * or next day in the collection's own order. The last day leads back to the
 * collection rather than to an unrelated design.
 */
export default function DesignSeriesPanel({ membership }) {
  const { collection, day, total, prev, next } = membership;
  const unit = collection.series.unit;
  const href = `/collections/${collection.slug}`;
  const label = formatSeriesDay(unit, day);
  return (
    <section aria-labelledby={`series-${collection.slug}`} className="mt-8 border border-rule bg-paper-raised p-5">
      <h2 id={`series-${collection.slug}`} className="text-xl">
        {label} of {total} ·{" "}
        <Link href={href} className="text-terracotta underline-offset-4 hover:underline">
          {collection.name}
        </Link>
      </h2>
      <div className="mt-4">
        <CompletedToggle series={collection.slug} slug={membership.slug} title={membership.title} dayLabel={label} variant="labelled" />
      </div>
      <nav aria-label={`${collection.name}: previous and next`} className="mt-4 grid grid-cols-2 gap-3 text-sm">
        {prev ? (
          <Link href={designPath(prev.design.slug)} rel="prev" className="flex min-h-12 flex-col justify-center border-t border-rule pt-2 hover:text-terracotta">
            <span className="text-ink-muted">← {formatSeriesDay(unit, prev.day)}</span>
            <span className="font-medium">{prev.design.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={designPath(next.design.slug)} rel="next" className="flex min-h-12 flex-col justify-center border-t border-rule pt-2 text-right hover:text-terracotta">
            <span className="text-ink-muted">{formatSeriesDay(unit, next.day)} →</span>
            <span className="font-medium">{next.design.title}</span>
          </Link>
        ) : (
          <Link href={href} className="flex min-h-12 flex-col justify-center border-t border-rule pt-2 text-right hover:text-terracotta">
            <span className="text-ink-muted">Last {unit.toLowerCase()}</span>
            <span className="inline-flex items-center justify-end gap-1 font-medium">
              Back to all {total} <Icon name="arrowRight" className="size-4" />
            </span>
          </Link>
        )}
      </nav>
    </section>
  );
}
