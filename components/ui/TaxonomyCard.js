import Link from "next/link";

/**
 * Text card linking to a category, occasion or collection page. Use
 * headingLevel={2} when the cards sit directly under the page's h1.
 */
export default function TaxonomyCard({ href, title, summary, meta, headingLevel = 3 }) {
  const Heading = `h${headingLevel}`;
  return (
    <Link
      href={href}
      className="group flex h-full flex-col border-t border-ink/15 pt-5 pb-2 transition-colors hover:border-terracotta"
    >
      <Heading className="text-2xl group-hover:text-terracotta">{title}</Heading>
      <p className="mt-2 flex-1 leading-relaxed text-ink-muted">{summary}</p>
      {meta && <p className="mt-4 text-sm font-medium text-ink-muted">{meta}</p>}
    </Link>
  );
}
