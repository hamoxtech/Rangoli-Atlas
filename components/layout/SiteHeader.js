import Link from "next/link";
import Logo from "@/components/brand/Logo";
import FavouritesLink from "@/components/layout/FavouritesLink";
import MobileNav from "@/components/layout/MobileNav";
import NavLinks from "@/components/layout/NavLinks";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import { PRIMARY_NAV, UTILITY_NAV } from "@/constants/navigation";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper/95 backdrop-blur">
      <Container className="relative flex h-16 items-center gap-4">
        <Logo />
        <nav aria-label="Main" className="ml-auto hidden md:block">
          <NavLinks
            items={PRIMARY_NAV}
            className="flex items-center gap-1"
            linkClassName="px-3 py-2 text-[0.95rem] font-medium transition-colors"
          />
        </nav>
        <div className="ml-auto flex items-center md:ml-2 md:border-l md:border-rule md:pl-2">
          <Link
            href={UTILITY_NAV.search.href}
            aria-label={UTILITY_NAV.search.label}
            className="inline-flex size-11 items-center justify-center text-ink hover:text-terracotta"
          >
            <Icon name="search" className="size-[1.35rem]" />
          </Link>
          <FavouritesLink {...UTILITY_NAV.favourites} />
          <MobileNav items={PRIMARY_NAV} />
        </div>
      </Container>
    </header>
  );
}
