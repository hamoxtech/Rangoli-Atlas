import Link from "next/link";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import { formatDesignCount } from "@/lib/format";

function Tile({ tile, wideOnMobile }) {
  return (
    <Link
      href={tile.href}
      className={`group block ${wideOnMobile ? "grid grid-cols-2 items-center gap-4 sm:block" : ""}`}
    >
      <ArtworkImage
        image={tile.image}
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
        className="transition-opacity group-hover:opacity-90"
      />
      <div className={wideOnMobile ? "sm:pt-3" : "pt-3"}>
        <h3 className="text-xl leading-tight group-hover:text-terracotta sm:text-[1.4rem]">{tile.title}</h3>
        <p className="mt-1 text-sm text-ink-muted">
          {tile.count === null ? tile.summary : formatDesignCount(tile.count)}
        </p>
      </div>
    </Link>
  );
}

export default function BrowseCategories({ tiles }) {
  return (
    <section aria-labelledby="browse-heading" className="py-14 sm:py-20">
      <Container>
        <SectionHeading
          id="browse-heading"
          eyebrow="Browse"
          title="Choose where to begin"
          action={{ href: "/categories", label: "All styles and collections" }}
        />
        {/* Columns follow the number of tiles, which changes as styles gain designs. */}
        <ul className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 ${tiles.length <= 3 ? "sm:grid-cols-3" : tiles.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3 lg:grid-cols-5"}`}>
          {tiles.map((tile, index) => {
            // An odd last tile spans the row on phones instead of sitting alone.
            const wideOnMobile = index === tiles.length - 1 && tiles.length % 2 === 1;
            return (
              <li key={tile.key} className={wideOnMobile ? "col-span-2 sm:col-span-1" : ""}>
                <Tile tile={tile} wideOnMobile={wideOnMobile} />
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
