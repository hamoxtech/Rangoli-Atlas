import BeginnerSection from "@/components/home/BeginnerSection";
import BrowseCategories from "@/components/home/BrowseCategories";
import FeaturedDesigns from "@/components/home/FeaturedDesigns";
import Hero from "@/components/home/Hero";
import OccasionCollections from "@/components/home/OccasionCollections";
import SketchbookCta from "@/components/home/SketchbookCta";
import { getCategory, getDesigns, getHomeContent, toDesignSummary } from "@/lib/data";

export default function HomePage() {
  const { heroDesign, browse, featured, occasions, beginner } = getHomeContent();

  return (
    <>
      <Hero
        design={heroDesign}
        categoryName={getCategory(heroDesign.category).name}
        designCount={getDesigns().length}
      />
      <BrowseCategories tiles={browse} />
      <FeaturedDesigns designs={featured.map(toDesignSummary)} />
      <OccasionCollections occasions={occasions} />
      <BeginnerSection {...beginner} designs={beginner.designs.map(toDesignSummary)} />
      <SketchbookCta />
    </>
  );
}
