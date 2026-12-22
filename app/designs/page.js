import { Suspense } from "react";
import DesignGrid from "@/components/designs/DesignGrid";
import ExploreGallery from "@/components/explore/ExploreGallery";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import { getExploreConfig, getExploreRecords } from "@/lib/data";
import { emptyState, findDesigns } from "@/lib/explore";
import { formatDesignCount } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Explore Kolam and Rangoli designs",
  description:
    "Search and filter Kolam and Rangoli designs by style, difficulty, dots across, colour and occasion. Every design is free to download.",
  path: "/designs",
});

/**
 * Shown in the static HTML until the gallery reads the URL in the browser:
 * the first page of designs in the default order, so the page is never blank
 * and search engines see real links.
 */
function StaticFirstPage({ records, config }) {
  const { visible } = findDesigns(records, emptyState(config), config);
  return (
    <div className="lg:pl-[calc(15rem+3rem)]">
      <div className="h-13 border border-ink/20 bg-paper-raised" aria-hidden="true" />
      <p className="mt-6 border-b border-rule pb-4 font-semibold">{formatDesignCount(records.length)}</p>
      <div className="mt-6">
        <DesignGrid designs={visible} columns={3} eagerCount={3} />
      </div>
    </div>
  );
}

export default function ExplorePage() {
  // All filtering happens in the browser over this small static catalogue:
  // instant results, no server or API needed.
  const records = getExploreRecords();
  const config = getExploreConfig();

  return (
    <>
      <PageHeader
        eyebrow="Explore"
        title="Find your next design"
        description="Search by name, dots or occasion, then narrow by style, difficulty and colour. Every design is free to download and credited to its maker."
      />
      <Container className="py-8 sm:py-12">
        {/* useSearchParams needs a Suspense boundary to keep this page static. */}
        <Suspense fallback={<StaticFirstPage records={records} config={config} />}>
          <ExploreGallery records={records} config={config} />
        </Suspense>
      </Container>
    </>
  );
}
