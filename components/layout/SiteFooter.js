import Link from "next/link";
import LogoMark from "@/components/brand/LogoMark";
import CopyrightYear from "@/components/layout/CopyrightYear";
import HamoxAttribution from "@/components/layout/HamoxAttribution";
import Container from "@/components/ui/Container";
import { FOOTER_GROUPS, FOOTER_LEGAL } from "@/constants/navigation";
import { SITE } from "@/constants/site";
import { getFooterGroups } from "@/lib/data";

const LINK = "inline-flex min-h-10 items-center text-ink hover:text-terracotta";

function FooterColumn({ title, links }) {
  const id = `footer-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="eyebrow">
        {title}
      </h2>
      <ul className="mt-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={LINK}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Brand, then three short link columns (Explore, Collections, Learn & About).
 * Phones: brand on top, columns two across, so the footer stays short.
 * Only links to pages that exist are shown (see getFooterGroups).
 */
export default function SiteFooter() {
  const groups = getFooterGroups(FOOTER_GROUPS, SITE);

  return (
    <footer className="mt-auto border-t border-rule bg-paper-raised">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:grid-cols-3 sm:py-12 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="col-span-2 max-w-sm sm:col-span-3 lg:col-span-1">
          <p className="flex items-center gap-2 font-display text-2xl font-semibold">
            <LogoMark className="size-6" />
            {SITE.name}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            <span className="block font-medium text-ink">{SITE.tagline}</span>
            A curated library of Rangoli and Kolam designs. Free to use, with no account needed. Every design is
            credited.
          </p>
        </div>
        {groups.map((group) => (
          <FooterColumn key={group.title} title={group.title} links={group.links} />
        ))}
      </Container>
      <div className="border-t border-rule">
        <Container className="flex flex-col gap-2 py-4 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {SITE.name}. Artwork is credited to its makers on each design page.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:shrink-0 sm:flex-nowrap">
            <ul className="flex items-center gap-x-5">
              {FOOTER_LEGAL.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-10 items-center hover:text-terracotta">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <HamoxAttribution className="sm:border-l sm:border-rule sm:pl-5" />
          </div>
        </Container>
      </div>
    </footer>
  );
}
