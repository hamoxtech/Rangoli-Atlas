import Link from "next/link";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import SectionHeading from "@/components/ui/SectionHeading";
import TaxonomyCard from "@/components/ui/TaxonomyCard";
import {
  categoryImage,
  getCollections,
  getDesignsByCategory,
  getFamilies,
  getPublishedCategories,
  getUpcomingCategories,
} from "@/lib/data";
import { formatDesignCount } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Kolam and Rangoli styles",
  description: "Pulli Kolam, Sikku Kolam, Freehand Rangoli and Colour Rangoli: what makes each style distinct, and how to start drawing it.",
  path: "/categories",
});

export default function CategoriesPage() {
  const families = getFamilies();
  const publishedStyles = getPublishedCategories();
  const upcoming = getUpcomingCategories();
  const collections = getCollections();

  return (
    <>
      <PageHeader
        eyebrow="Categories"
        title="Ways of drawing on the threshold"
        description="Kolam and Rangoli each have their own materials, grids and rules. Start with the one you want to learn."
      />
      <Container className="space-y-20 py-12 sm:py-16">
        {families.map((family) => (
          <section key={family.slug} id={family.slug} aria-labelledby={`${family.slug}-heading`} className="scroll-mt-24">
            <SectionHeading
              id={`${family.slug}-heading`}
              eyebrow={family.aliases.length > 0 ? `Also called ${family.aliases.join(", ")}` : "Family"}
              title={family.name}
              description={family.description}
            />
            {publishedStyles.some((category) => category.family === family.slug) && (
            <ul className="grid gap-10 sm:grid-cols-2">
              {publishedStyles.filter((category) => category.family === family.slug).map((category) => (
                <li key={category.slug}>
                  <Link href={`/categories/${category.slug}`} className="group grid grid-cols-[7rem_1fr] gap-5 sm:grid-cols-[9rem_1fr]">
                    <ArtworkImage image={categoryImage(category)} sizes="9rem" />
                    <div>
                      <h3 className="text-2xl leading-tight group-hover:text-terracotta">{category.name}</h3>
                      <p className="mt-2 leading-relaxed text-ink-muted">{category.summary}</p>
                      <p className="mt-2 text-sm font-semibold">{formatDesignCount(getDesignsByCategory(category.slug).length)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            )}
            {upcoming.some((category) => category.family === family.slug) && (
              <div className="mt-8 border-t border-rule pt-6">
                <h3 className="eyebrow">Not in the atlas yet</h3>
                <ul className="mt-3 space-y-3">
                  {upcoming
                    .filter((category) => category.family === family.slug)
                    .map((category) => (
                      <li key={category.slug} className="leading-relaxed text-ink-muted">
                        <span className="font-medium text-ink">{category.name}</span>: {category.summary} Designs
                        will be added as artists share them.
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>
        ))}
        {collections.length > 0 && (
          <section id="collections" aria-labelledby="collections-heading" className="scroll-mt-24">
            <SectionHeading
              id="collections-heading"
              eyebrow="Collections"
              title="Designs grouped for you"
              action={{ href: "/collections", label: "All collections" }}
            />
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {collections.map((collection) => (
                <li key={collection.slug}>
                  <TaxonomyCard
                    href={`/collections/${collection.slug}`}
                    title={collection.name}
                    summary={collection.description}
                    meta={formatDesignCount(collection.count)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </>
  );
}
