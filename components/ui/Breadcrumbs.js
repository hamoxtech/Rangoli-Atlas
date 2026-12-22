import Link from "next/link";

/**
 * Breadcrumb trail. `items` is [{ label, href }]; the last item is the
 * current page and is not a link. The visual trail wraps on small screens
 * and the current page is truncated rather than overflowing.
 */
export default function Breadcrumbs({ items, className = "" }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <li key={item.label} className={`flex min-w-0 items-center gap-2 ${current ? "max-w-full" : ""}`}>
              {index > 0 && <span aria-hidden="true" className="text-rule">/</span>}
              {current ? (
                <span aria-current="page" className="truncate text-ink">{item.label}</span>
              ) : (
                <Link href={item.href} className="py-1 underline-offset-4 hover:text-terracotta hover:underline">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
