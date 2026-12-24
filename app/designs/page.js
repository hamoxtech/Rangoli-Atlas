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
    <div className="lg:pl-72">
      <div className="h-13 border border-ink/20 bg-paper-raised" aria-hidden="true" />
      <p className="mt-6 border-b border-rule pb-4 font-semibold">{formatDesignCount(records.length)}</p>
      <div className="mt-6">
        {/* Same heading structure as the interactive gallery. */}
        <h2 className="sr-only">Results</h2>
        <DesignGrid designs={visible} columns={3} eagerCount={3} />
      </div>
    </div>
  );
}

export default function ExplorePage() {
  // Filtering happens in the browser over the static search index: instant
  // results, no server or API. The records are only used here to render the
  // first page into the HTML; the gallery fetches the index when it mounts.
  // (No preload hint: Next.js prefetches /designs from every page that links
  // to it, and the hint would make all those pages download the index.)
  const records = getExploreRecords();
  const config = getExploreConfig();
  const firstPage = <StaticFirstPage records={records} config={config} />;

  return (
    <>
      <PageHeader
        eyebrow="Explore"
        title="Find your next design"
        description="Search by name, dots or occasion, then narrow by style, difficulty and colour. Every design is free to download and credited to its maker."
      />
      <Container className="py-8 sm:py-12">
        {/* useSearchParams needs a Suspense boundary to keep this page static. */}
        <Suspense fallback={firstPage}>
          <ExploreGallery config={config} fallback={firstPage} />
        </Suspense>
      </Container>
    </>
  );
}
