import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import { formatDesignCount } from "@/lib/format";

export default function OccasionCollections({ occasions }) {
  return (
    <section aria-labelledby="occasions-heading" className="border-t border-rule py-14 sm:py-20">
      <Container>
        <SectionHeading
          id="occasions-heading"
          eyebrow="Occasions"
          title="A design for the day"
          action={{ href: "/occasions", label: "All occasions" }}
        />
        <ul className="grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {occasions.map((occasion) => (
            <li key={occasion.slug} className="bg-paper">
              <Link
                href={`/occasions/${occasion.slug}`}
                className="group flex h-full items-center gap-4 p-4 hover:bg-paper-raised sm:p-5 lg:flex-col lg:items-start"
              >
                <div className="aspect-square w-24 shrink-0 overflow-hidden bg-paper-deep sm:w-28 lg:w-full">
                  {occasion.image && (
                    // Decorative: the link's text already names the occasion, and
                    // this artwork has full alt text on its own design page.
                    <Image
                      src={occasion.image.src}
                      alt=""
                      data-decorative=""
                      width={occasion.image.width}
                      height={occasion.image.height}
                      sizes="(min-width: 1024px) 25vw, 112px"
                      unoptimized={occasion.image.src.endsWith(".svg")}
                      className="size-full object-cover transition-opacity group-hover:opacity-90"
                    />
                  )}
                </div>
                <div>
                  <h3 className="text-2xl leading-tight group-hover:text-terracotta">{occasion.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">{occasion.summary}</p>
                  <p className="mt-2 text-sm font-semibold text-ink">{formatDesignCount(occasion.count)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
