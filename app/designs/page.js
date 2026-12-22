import DesignGrid from "@/components/designs/DesignGrid";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import SectionHeading from "@/components/ui/SectionHeading";
import { DIFFICULTY_LEVELS } from "@/constants/designs";
import { getDesigns, getDesignsByDifficulty, toDesignSummary } from "@/lib/data";
import { formatDesignCount } from "@/lib/format";

export const metadata = {
  title: "Explore designs",
  description: "Browse Rangoli and Kolam designs from nine dots to forty-nine, grouped by difficulty.",
};

const LEVEL_COPY = {
  beginner: "Small grids and a single line. Start here.",
  intermediate: "Twenty-five dots and more, with turns inside the grid.",
  advanced: "Large grids for a long morning or a festival doorstep.",
};

export default function DesignsPage() {
  const total = getDesigns().length;
  const levels = DIFFICULTY_LEVELS.map((level) => ({
    ...level,
    designs: getDesignsByDifficulty(level.id).map(toDesignSummary),
  })).filter((level) => level.designs.length > 0);

  return (
    <>
      <PageHeader
        eyebrow={formatDesignCount(total)}
        title="Explore designs"
        description="Grouped from easiest to hardest. Every design is free to download and credited to its maker."
      >
        {levels.length > 1 && (
          <nav aria-label="Jump to difficulty" className="mt-6 flex flex-wrap gap-2">
            {levels.map((level) => (
              <a
                key={level.id}
                href={`#${level.id}`}
                className="inline-flex min-h-11 items-center border border-ink/20 px-4 text-sm font-semibold hover:border-ink"
              >
                {level.label}
              </a>
            ))}
          </nav>
        )}
      </PageHeader>
      <Container className="space-y-16 py-12 sm:py-16">
        {levels.length === 0 && (
          <EmptyState title="The first designs are on their way">
            We only publish artwork we have permission to share.
          </EmptyState>
        )}
        {levels.map((level) => (
          <section key={level.id} id={level.id} aria-labelledby={`${level.id}-heading`} className="scroll-mt-24">
            <SectionHeading id={`${level.id}-heading`} eyebrow={formatDesignCount(level.designs.length)} title={level.label} description={LEVEL_COPY[level.id]} />
            <DesignGrid designs={level.designs} />
          </section>
        ))}
      </Container>
    </>
  );
}
