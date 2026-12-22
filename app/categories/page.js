import Link from "next/link";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import SectionHeading from "@/components/ui/SectionHeading";
import { getCategoriesByFamily, getDesignsByCategory, getFamilies, resolveImage } from "@/lib/data";
import { formatDesignCount } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Kolam and Rangoli styles",
  description: "Pulli Kolam, Sikku Kolam, Freehand Rangoli and Colour Rangoli: what makes each style distinct, and how to start drawing it.",
  path: "/categories",
});

export default function CategoriesPage() {
  const families = getFamilies();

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
            <ul className="grid gap-10 sm:grid-cols-2">
              {getCategoriesByFamily(family.slug).map((category) => (
                <li key={category.slug}>
                  <Link href={`/categories/${category.slug}`} className="group grid grid-cols-[7rem_1fr] gap-5 sm:grid-cols-[9rem_1fr]">
                    <ArtworkImage image={resolveImage(category.image)} sizes="9rem" />
                    <div>
                      <h3 className="text-2xl leading-tight group-hover:text-terracotta">{category.name}</h3>
                      <p className="mt-2 leading-relaxed text-ink-muted">{category.summary}</p>
                      <p className="mt-2 text-sm font-semibold">{formatDesignCount(getDesignsByCategory(category.slug).length)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Container>
    </>
  );
}
