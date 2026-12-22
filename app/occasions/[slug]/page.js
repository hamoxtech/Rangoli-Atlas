import { notFound } from "next/navigation";
import DesignGrid from "@/components/designs/DesignGrid";
import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import { getDesignsByOccasion, getOccasion, getOccasions, toDesignSummary } from "@/lib/data";

export function generateStaticParams() {
  return getOccasions().map((occasion) => ({ slug: occasion.slug }));
}

export async function generateMetadata({ params }) {
  const occasion = getOccasion((await params).slug);
  if (!occasion) return {};
  return { title: `${occasion.name} designs`, description: occasion.summary };
}

export default async function OccasionPage({ params }) {
  const occasion = getOccasion((await params).slug);
  if (!occasion) notFound();

  const designs = getDesignsByOccasion(occasion.slug).map(toDesignSummary);

  return (
    <>
      <PageHeader eyebrow="Occasion" title={occasion.name} description={occasion.summary} />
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
      </Container>
    </>
  );
}
