import Link from "next/link";

/**
 * The parts of a collection with their real counts. Parts with nothing
 * published yet are listed without a link as "not in the atlas yet", so an
 * empty theme is never presented as a finished collection.
 */
export default function SubgroupLinks({ id, title, groups, className = "" }) {
  if (groups.length === 0) return null;
  const ready = groups.filter((group) => group.href);
  const waiting = groups.filter((group) => !group.href);
  return (
    <nav aria-labelledby={id} className={className}>
      <h2 id={id} className="eyebrow">{title}</h2>
      {ready.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {ready.map((group) => (
            <li key={group.href}>
              <Link
                href={group.href}
                className="inline-flex min-h-11 items-center gap-2 border border-rule px-4 text-sm hover:border-terracotta hover:text-terracotta"
              >
                {group.label}
                <span className="text-ink-muted">{group.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {waiting.length > 0 && (
        <p className="mt-3 text-sm text-ink-muted">
          Not in the atlas yet: {waiting.map((group) => group.label).join(", ")}. Designs will be added as artists share them.
        </p>
      )}
    </nav>
  );
}
