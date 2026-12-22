import { notFound } from "next/navigation";
import DesignGrid from "@/components/designs/DesignGrid";
import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import JsonLd from "@/components/ui/JsonLd";
import LinkList from "@/components/ui/LinkList";
import PageHeader from "@/components/ui/PageHeader";
import { getCategories, getDesignsByOccasion, getOccasion, getOccasions, toDesignSummary } from "@/lib/data";
import { formatDesignCount } from "@/lib/format";
import { breadcrumbJsonLd, designShareImage, pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return getOccasions().map((occasion) => ({ slug: occasion.slug }));
}

function load(slug) {
  const occasion = getOccasion(slug);
  if (!occasion) notFound();
  return { occasion, designs: getDesignsByOccasion(occasion.slug) };
}

/** "Sikku Kolam" or "Sikku Kolam and Colour Rangoli": the styles actually present. */
function styleNames(designs) {
  const names = getCategories()
    .filter((category) => designs.some((design) => design.category === category.slug))
    .map((category) => category.name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
}

export async function generateMetadata({ params }) {
  const { occasion, designs } = load((await params).slug);
  return pageMetadata({
    title: `${occasion.name} Kolam and Rangoli designs`,
    description:
      designs.length > 0
        ? `${occasion.summary} ${formatDesignCount(designs.length)} in ${styleNames(designs)}, free to download and draw.`
        : occasion.summary,
    path: `/occasions/${occasion.slug}`,
    ...(designs[0] && { image: designShareImage(designs[0]) }),
    // Thin until designs exist: usable, but kept out of search results.
    index: designs.length > 0,
  });
}

export default async function OccasionPage({ params }) {
  const { occasion, designs: occasionDesigns } = load((await params).slug);
  const designs = occasionDesigns.map(toDesignSummary);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Occasions", href: "/occasions" },
    { label: occasion.name, href: `/occasions/${occasion.slug}` },
  ];
  const otherOccasions = getOccasions()
    .filter((item) => item.slug !== occasion.slug)
    .map((item) => ({ label: item.name, href: `/occasions/${item.slug}`, count: getDesignsByOccasion(item.slug).length }));
  const styles = getCategories()
    .map((category) => ({
      label: category.name,
      href: `/categories/${category.slug}`,
      count: occasionDesigns.filter((design) => design.category === category.slug).length,
    }))
    .filter((link) => link.count > 0);

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", ...breadcrumbJsonLd(crumbs) }} />
      <PageHeader breadcrumbs={crumbs} eyebrow="Occasion" title={occasion.name} description={occasion.summary} />
      <Container className="py-10 sm:py-14">
        {designs.length > 0 ? (
          <DesignGrid designs={designs} />
        ) : (
          <EmptyState
            title={`No ${occasion.name} designs yet`}
            action={<ButtonLink href="/occasions" variant="secondary">See other occasions</ButtonLink>}
          >
            Designs for this occasion will appear here once they are drawn and credited.
          </EmptyState>
        )}
        <div className="mt-14 grid gap-10 border-t border-rule pt-10 md:grid-cols-2">
          <LinkList id="style-links" title={`Styles for ${occasion.name}`} links={styles} />
          <LinkList id="occasion-links" title="Other occasions" links={otherOccasions} />
        </div>
      </Container>
    </>
  );
}
