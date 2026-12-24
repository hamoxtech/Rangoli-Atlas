import Container from "@/components/ui/Container";
import JsonLd from "@/components/ui/JsonLd";
import PageHeader from "@/components/ui/PageHeader";
import TaxonomyCard from "@/components/ui/TaxonomyCard";
import { getCollections } from "@/lib/data";
import { formatDesignCount } from "@/lib/format";
import { collectionPageJsonLd, pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Rangoli and Kolam collections",
  description: "Hand-picked groups of Rangoli and Kolam designs: easy designs for beginners, festival designs and more, each with dot grids and guides.",
  path: "/collections",
});

const CRUMBS = [
  { label: "Home", href: "/" },
  { label: "Collections", href: "/collections" },
];

export default function CollectionsPage() {
  const collections = getCollections();
  return (
    <>
      <JsonLd data={collectionPageJsonLd({ path: "/collections", name: metadata.title, description: metadata.description, crumbs: CRUMBS })} />
      <PageHeader
        breadcrumbs={CRUMBS}
        eyebrow="Collections"
        title="Collections"
        description="Designs grouped by what you want to draw: where to begin, or what the day calls for."
      />
      <Container className="py-10 sm:py-14">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <li key={collection.slug}>
              <TaxonomyCard
                headingLevel={2}
                href={`/collections/${collection.slug}`}
                title={collection.name}
                summary={collection.description}
                meta={formatDesignCount(collection.count)}
              />
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
