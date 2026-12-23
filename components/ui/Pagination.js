import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { pagePath } from "@/lib/pagination";

/**
 * Numbered page links for a listing. Plain links (crawlable, work without
 * JavaScript); the current page is marked with aria-current. Renders
 * nothing for single-page listings.
 */
export default function Pagination({ basePath, page, pages, label }) {
  if (pages <= 1) return null;
  const item = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 border px-3 text-sm font-semibold";
  return (
    <nav aria-label={label} className="mt-12 border-t border-rule pt-8">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {page > 1 && (
          <li>
            <Link href={pagePath(basePath, page - 1)} rel="prev" className={`${item} border-ink/25 hover:border-ink`}>
              <Icon name="arrowRight" className="size-4 rotate-180" />
              Previous
            </Link>
          </li>
        )}
        {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
          <li key={number}>
            {number === page ? (
              <span aria-current="page" className={`${item} border-ink bg-ink text-paper`}>
                <span className="sr-only">Page </span>
                {number}
              </span>
            ) : (
              <Link href={pagePath(basePath, number)} className={`${item} border-ink/25 hover:border-ink`}>
                <span className="sr-only">Page </span>
                {number}
              </Link>
            )}
          </li>
        ))}
        {page < pages && (
          <li>
            <Link href={pagePath(basePath, page + 1)} rel="next" className={`${item} border-ink/25 hover:border-ink`}>
              Next
              <Icon name="arrowRight" className="size-4" />
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
