import { notFound } from "next/navigation";
import DesignGrid from "@/components/designs/DesignGrid";
import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import JsonLd from "@/components/ui/JsonLd";
import LinkList from "@/components/ui/LinkList";
import PageHeader from "@/components/ui/PageHeader";
import {
  getCategories,
  getCategory,
  getDesign,
  getDesignsByCategory,
  getDesignsByOccasion,
  getFamilies,
  getOccasions,
  toDesignSummary,
} from "@/lib/data";
import { breadcrumbJsonLd, designShareImage, pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return getCategories().map((category) => ({ slug: category.slug }));
}

function load(slug) {
  const category = getCategory(slug);
  if (!category) notFound();
  return { category, designs: getDesignsByCategory(category.slug) };
}

export async function generateMetadata({ params }) {
  const { category, designs } = load((await params).slug);
  const cover = category.image.design ? getDesign(category.image.design) : designs[0];
  return pageMetadata({
    title: `${category.name} designs`,
    description:
      designs.length > 0
        ? `${category.summary} Browse ${designs.length} free ${category.name} ${designs.length === 1 ? "design" : "designs"} to download and draw.`
        : category.summary,
    path: `/categories/${category.slug}`,
    ...(cover && { image: designShareImage(cover) }),
    // A style with no designs yet is a thin page: visitors can still use it,
    // but it stays out of search results until designs are added.
    index: designs.length > 0,
  });
}

export default async function CategoryPage({ params }) {
  const { category, designs: categoryDesigns } = load((await params).slug);
  const designs = categoryDesigns.map(toDesignSummary);
  const family = getFamilies().find((item) => item.slug === category.family);
  const siblings = getCategories().filter((item) => item.family === category.family && item.slug !== category.slug);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Categories", href: "/categories" },
    { label: category.name, href: `/categories/${category.slug}` },
  ];
  const otherStyles = getCategories()
    .filter((item) => item.slug !== category.slug)
    .map((item) => ({ label: item.name, href: `/categories/${item.slug}`, count: getDesignsByCategory(item.slug).length }));
  const slugs = new Set(categoryDesigns.map((design) => design.slug));
  const occasionLinks = getOccasions()
    .map((occasion) => ({
      label: occasion.name,
      href: `/occasions/${occasion.slug}`,
      count: getDesignsByOccasion(occasion.slug).filter((design) => slugs.has(design.slug)).length,
    }))
    .filter((link) => link.count > 0);

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", ...breadcrumbJsonLd(crumbs) }} />
      <PageHeader breadcrumbs={crumbs} eyebrow={family.name} title={category.name} description={category.description}>
        {category.aliases?.length > 0 && (
          <p className="mt-4 text-sm text-ink-muted">Also known as {category.aliases.join(", ")}</p>
        )}
      </PageHeader>
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="mb-8 text-3xl">{category.name} designs</h2>
          {designs.length > 0 ? (
            <DesignGrid designs={designs} columns={3} />
          ) : (
            <EmptyState
              title={`No ${category.name} designs yet`}
              action={
                siblings[0] && (
                  <ButtonLink href={`/categories/${siblings[0].slug}`} variant="secondary">
                    See {siblings[0].name}
                  </ButtonLink>
                )
              }
            >
              Designs in this style will appear here once they are drawn and credited.
            </EmptyState>
          )}
        </div>
        <aside className="space-y-10 lg:col-span-4">
          {category.howTo?.length > 0 && (
            <section aria-labelledby="how-heading">
              <h2 id="how-heading" className="text-2xl">How to draw it</h2>
              <ol className="mt-4 list-decimal space-y-3 pl-5 leading-relaxed text-ink-muted marker:text-terracotta">
                {category.howTo.map((step) => <li key={step}>{step}</li>)}
              </ol>
            </section>
          )}
          <LinkList id="occasion-links" title={`${category.name} by occasion`} links={occasionLinks} />
          <LinkList id="style-links" title="Other styles" links={otherStyles} />
        </aside>
      </Container>
    </>
  );
}
