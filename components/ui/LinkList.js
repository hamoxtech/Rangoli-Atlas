import Link from "next/link";

/**
 * A labelled list of text links with optional counts: used to cross-link
 * styles and occasions so visitors (and crawlers) can move between them.
 */
export default function LinkList({ id, title, links }) {
  if (links.length === 0) return null;
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="eyebrow">{title}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center gap-2 border border-rule px-4 text-sm hover:border-terracotta hover:text-terracotta"
            >
              {link.label}
              {link.count !== undefined && <span className="text-ink-muted">{link.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
