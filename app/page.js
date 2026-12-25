import BeginnerSection from "@/components/home/BeginnerSection";
import BrowseCategories from "@/components/home/BrowseCategories";
import FeaturedDesigns from "@/components/home/FeaturedDesigns";
import GuideHighlight from "@/components/home/GuideHighlight";
import Hero from "@/components/home/Hero";
import OccasionCollections from "@/components/home/OccasionCollections";
import RecentDesigns from "@/components/home/RecentDesigns";
import SaveDesignsCta from "@/components/home/SaveDesignsCta";
import SeasonalCollection from "@/components/home/SeasonalCollection";
import SubmitDesignCta from "@/components/home/SubmitDesignCta";
import FeatureGrid from "@/components/ui/FeatureGrid";
import JsonLd from "@/components/ui/JsonLd";
import { SITE } from "@/constants/site";
import { getCategory, getCollection, getHomeContent, toDesignSummary } from "@/lib/data";
import { organizationJsonLd, pageMetadata, websiteJsonLd } from "@/lib/metadata";

export const metadata = pageMetadata({ description: SITE.description, path: "/" });

/** The site's name (shown above results) and its publisher. */
const HOME_JSON_LD = { "@context": "https://schema.org", "@graph": [websiteJsonLd(), organizationJsonLd()] };

/**
 * Order: hero and search → styles → featured → "a collection for
 * everyone" → seasonal series →
 * festivals and themes →
 * beginner introduction → one step-by-step guide → recently added → closing
 * call to action. Sections with nothing to show are left out.
 */
export default function HomePage() {
  const { heroDesign, heroDescription, intro, browse, featured, occasions, beginner, guide, recent, seasonal } = getHomeContent();
  const guideCollection = getCollection("step-by-step");
  // Don't repeat designs already shown higher up the page.
  const shown = new Set([heroDesign.slug, ...featured.map((design) => design.slug), ...beginner.designs.map((design) => design.slug)]);

  return (
    <>
      <JsonLd data={HOME_JSON_LD} />
      <Hero
        design={heroDesign}
        categoryName={getCategory(heroDesign.category).name}
        description={heroDescription}
      />
      <BrowseCategories tiles={browse} />
      <FeaturedDesigns designs={featured.map(toDesignSummary)} />
      {intro && <FeatureGrid id="intro-heading" {...intro} />}
      {seasonal && <SeasonalCollection {...seasonal} />}
      <OccasionCollections occasions={occasions} />
      <BeginnerSection {...beginner} designs={beginner.designs.map(toDesignSummary)} />
      {guide?.guide && (
        <GuideHighlight
          design={guide.design}
          guide={guide.guide}
          allGuidesHref={guideCollection ? `/collections/${guideCollection.slug}` : null}
        />
      )}
      <RecentDesigns designs={recent.filter((design) => !shown.has(design.slug)).slice(0, 4).map(toDesignSummary)} />
      {SITE.contactEmail ? <SubmitDesignCta /> : <SaveDesignsCta />}
    </>
  );
}
