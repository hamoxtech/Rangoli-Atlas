import DesignGrid from "@/components/designs/DesignGrid";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";

export default function FeaturedDesigns({ designs }) {
  return (
    <section aria-labelledby="featured-heading" className="border-t border-rule py-14 sm:py-20">
      <Container>
        <SectionHeading
          id="featured-heading"
          eyebrow="Featured"
          title="From the sketchbook"
          description="Each design shows its dot grid, so you know what you are taking on before you start."
          action={{ href: "/designs", label: "Explore all designs" }}
        />
        <DesignGrid designs={designs} />
      </Container>
    </section>
  );
}
