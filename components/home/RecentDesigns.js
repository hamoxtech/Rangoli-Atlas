import DesignGrid from "@/components/designs/DesignGrid";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";

/** The most recently added designs (by addedOn), linking to Explore sorted newest first. */
export default function RecentDesigns({ designs }) {
  if (designs.length === 0) return null;
  return (
    <section aria-labelledby="recent-heading" className="border-t border-rule py-14 sm:py-20">
      <Container>
        <SectionHeading
          id="recent-heading"
          eyebrow="Just added"
          title="Recently added designs"
          action={{ href: "/designs?sort=newest", label: "See all, newest first" }}
        />
        <DesignGrid designs={designs} />
      </Container>
    </section>
  );
}
