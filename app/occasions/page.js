import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import TaxonomyCard from "@/components/ui/TaxonomyCard";
import { getDesignsByOccasion, getOccasions } from "@/lib/data";
import { formatDesignCount } from "@/lib/format";

export const metadata = {
  title: "Occasions",
  description: "Find Rangoli and Kolam designs for Pongal, Diwali, Margazhi, weddings and every day.",
};

export default function OccasionsPage() {
  const occasions = getOccasions();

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
