import Link from "next/link";

/** Text card linking to a category or occasion page. */
export default function TaxonomyCard({ href, title, summary, meta }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col border-t border-ink/15 pt-5 pb-2 transition-colors hover:border-terracotta"
    >
      <h3 className="text-2xl group-hover:text-terracotta">{title}</h3>
      <p className="mt-2 flex-1 leading-relaxed text-ink-muted">{summary}</p>
      {meta && <p className="mt-4 text-sm font-medium text-ink-muted">{meta}</p>}
    </Link>
  );
}
