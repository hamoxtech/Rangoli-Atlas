import Link from "next/link";
import LogoMark from "@/components/brand/LogoMark";
import CopyrightYear from "@/components/layout/CopyrightYear";
import Container from "@/components/ui/Container";
import { FOOTER_ABOUT_NAV, FOOTER_NAV } from "@/constants/navigation";
import { SITE } from "@/constants/site";
import { getCollections, getPublishedCategories } from "@/lib/data";

function FooterColumn({ title, items }) {
  return (
    <div>
      <h2 className="eyebrow">{title}</h2>
      <ul className="mt-4 space-y-1">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="inline-block py-1 text-ink hover:text-terracotta">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SiteFooter() {
  const collectionLinks = getCollections().map((collection) => ({
    href: `/collections/${collection.slug}`,
    label: collection.name,
  }));
  const categoryLinks = getPublishedCategories().map((category) => ({
    href: `/categories/${category.slug}`,
    label: category.name,
  }));

  return (
    <footer className="mt-auto border-t border-rule bg-paper-raised">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 max-w-xs lg:col-span-1">
          <p className="flex items-center gap-2 font-display text-2xl font-semibold">
            <LogoMark className="size-6" />
            {SITE.name}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            <span className="block font-medium text-ink">{SITE.tagline}</span>
            A curated library of Rangoli and Kolam designs. Free to use, with no account needed. Every
            design is credited.
          </p>
        </div>
        <FooterColumn title="Navigate" items={FOOTER_NAV} />
        <FooterColumn title="Categories" items={[...categoryLinks, ...collectionLinks]} />
        <FooterColumn title="About" items={FOOTER_ABOUT_NAV} />
      </Container>
      <div className="border-t border-rule">
        <Container className="py-5 text-sm text-ink-muted">
          <p>
            © <CopyrightYear /> {SITE.name}. Artwork is credited to its makers on each design page.
          </p>
        </Container>
      </div>
    </footer>
  );
}
