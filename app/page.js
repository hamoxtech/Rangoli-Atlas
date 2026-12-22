import BeginnerSection from "@/components/home/BeginnerSection";
import BrowseCategories from "@/components/home/BrowseCategories";
import FeaturedDesigns from "@/components/home/FeaturedDesigns";
import Hero from "@/components/home/Hero";
import OccasionCollections from "@/components/home/OccasionCollections";
import SaveDesignsCta from "@/components/home/SaveDesignsCta";
import JsonLd from "@/components/ui/JsonLd";
import { SITE } from "@/constants/site";
import { getCategory, getDesigns, getHomeContent, toDesignSummary } from "@/lib/data";
import { absoluteUrl, pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({ description: SITE.description, path: "/" });

/** Tells search engines the site's name (shown above results). */
const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE.name,
  url: absoluteUrl("/"),
  description: SITE.description,
  inLanguage: "en-IN",
};

export default function HomePage() {
  const { heroDesign, browse, featured, occasions, beginner } = getHomeContent();

  return (
    <>
      <JsonLd data={WEBSITE_JSON_LD} />
      <Hero
        design={heroDesign}
        categoryName={getCategory(heroDesign.category).name}
        designCount={getDesigns().length}
      />
      <BrowseCategories tiles={browse} />
      <FeaturedDesigns designs={featured.map(toDesignSummary)} />
      <OccasionCollections occasions={occasions} />
      <BeginnerSection {...beginner} designs={beginner.designs.map(toDesignSummary)} />
      <SaveDesignsCta />
    </>
  );
}
