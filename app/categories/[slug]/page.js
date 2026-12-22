import { notFound } from "next/navigation";
import DesignGrid from "@/components/designs/DesignGrid";
import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import { getCategories, getCategory, getDesignsByCategory, getFamilies, toDesignSummary } from "@/lib/data";

export function generateStaticParams() {
  return getCategories().map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }) {
  const category = getCategory((await params).slug);
  if (!category) return {};
  return { title: category.name, description: category.summary };
}

export default async function CategoryPage({ params }) {
  const category = getCategory((await params).slug);
  if (!category) notFound();

  const family = getFamilies().find((item) => item.slug === category.family);
  const designs = getDesignsByCategory(category.slug).map(toDesignSummary);
  const siblings = getCategories().filter((item) => item.family === category.family && item.slug !== category.slug);

  return (
    <>
      <PageHeader eyebrow={family.name} title={category.name} description={category.description}>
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
        {category.howTo?.length > 0 && (
          <aside aria-labelledby="how-heading" className="lg:col-span-4">
            <h2 id="how-heading" className="text-2xl">How to draw it</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 leading-relaxed text-ink-muted marker:text-terracotta">
              {category.howTo.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </aside>
        )}
      </Container>
    </>
  );
}
