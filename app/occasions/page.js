import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import TaxonomyCard from "@/components/ui/TaxonomyCard";
import { getDesignsByOccasion, getPublishedOccasions } from "@/lib/data";
import { formatDesignCount } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Kolam and Rangoli designs by occasion",
  description: "Find Rangoli and Kolam designs for Pongal, Diwali, Tamil New Year, Margazhi mornings, weddings and the daily doorstep.",
  path: "/occasions",
});

export default function OccasionsPage() {
  const occasions = getPublishedOccasions();

  return (
    <>
      <PageHeader
        eyebrow="Occasions"
        title="A design for every day"
        description="From the daily threshold kolam to festival mornings."
      />
      <Container className="py-10 sm:py-14">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {occasions.map((occasion) => (
            <li key={occasion.slug}>
              <TaxonomyCard
                headingLevel={2}
                href={`/occasions/${occasion.slug}`}
                title={occasion.name}
                summary={occasion.summary}
                meta={formatDesignCount(getDesignsByOccasion(occasion.slug).length)}
              />
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
