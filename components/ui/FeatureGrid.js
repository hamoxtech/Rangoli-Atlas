import Link from "next/link";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";

/**
 * A short row of points with icons: "A collection for everyone" on the
 * homepage and "What you'll find here" on About (items resolved in
 * lib/data.js). Items with a page are links over the whole item; the rest
 * are plain text.
 */
export default function FeatureGrid({ id, title, items }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id} className="border-t border-rule py-12 sm:py-16">
      <Container>
        <h2 id={id} className="text-3xl leading-tight sm:text-4xl">
          {title}
        </h2>
        <ul className="mt-8 grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.title} className="relative bg-paper p-5 sm:p-6 has-[a:hover]:bg-paper-raised">
              <Icon name={item.icon} className="size-6 text-terracotta" />
              <h3 className="mt-4 font-display text-2xl leading-snug">
                {item.href ? (
                  <Link
                    href={item.href}
                    className="after:absolute after:inset-0 hover:text-terracotta focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-terracotta"
                  >
                    {item.title}
                  </Link>
                ) : (
                  item.title
                )}
              </h3>
              <p className="mt-2 leading-relaxed text-ink-muted">{item.text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
