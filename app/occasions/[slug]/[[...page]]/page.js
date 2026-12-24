import { notFound } from "next/navigation";
import DesignGrid from "@/components/designs/DesignGrid";
import Container from "@/components/ui/Container";
import JsonLd from "@/components/ui/JsonLd";
import LinkList from "@/components/ui/LinkList";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import { pageSegments, paginate, pagePath, pageSuffix, parsePageSegment } from "@/lib/pagination";
import {
  familyWording,
  getCategories,
  getDesignsByOccasion,
  getOccasion,
  getPublishedOccasions,
  isOccasionPublished,
  linksWithin,
  otherListings,
  toDesignSummary,
} from "@/lib/data";
import { formatDesignCount } from "@/lib/format";
import { collectionPageJsonLd, designShareImage, pageMetadata, firstThatFits } from "@/lib/metadata";
import { designPath } from "@/lib/routes";

/** Only occasions with designs get pages (lib/catalogue.js), split into /page/N when large. */
export function generateStaticParams() {
  return getPublishedOccasions().flatMap((occasion) =>
    pageSegments(getDesignsByOccasion(occasion.slug).length).map((page) => ({ slug: occasion.slug, page })),
  );
}

async function load(params) {
  const { slug, page } = await params;
  const occasion = getOccasion(slug);
  if (!occasion || !isOccasionPublished(slug)) notFound();
  const designs = getDesignsByOccasion(occasion.slug);
  const number = parsePageSegment(page, designs.length);
  if (!number) notFound();
  return { occasion, designs, page: number, basePath: `/occasions/${occasion.slug}` };
}

/** "Sikku Kolam" or "Sikku Kolam and Colour Rangoli": the styles actually present. */
function styleNames(designs) {
  const names = getCategories()
    .filter((category) => designs.some((design) => design.category === category.slug))
    .map((category) => category.name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
}

export async function generateMetadata({ params }) {
  const { occasion, designs, page, basePath } = await load(params);
  const { pages } = paginate(designs, page);
  return pageMetadata({
    // Named after what is actually here: "Pongal Kolam designs" while only
    // kolams exist, "Pongal Rangoli and Kolam designs" once both do.
    title: `${occasion.seo?.title ?? `${occasion.name} ${familyWording(designs)} designs`}${pageSuffix(page, pages)}`,
    description:
      page === 1 && occasion.seo?.description ? occasion.seo.description : firstThatFits([
        `${occasion.summary} ${formatDesignCount(designs.length)} in ${styleNames(designs)}, free to download and draw.`,
        `${occasion.summary} ${formatDesignCount(designs.length)} in ${familyWording(designs)}, free to download and draw.`,
        `${occasion.summary} ${formatDesignCount(designs.length)}, free to download and draw.`,
      ], page > 1 ? 145 : 160) + (page > 1 ? ` Page ${page} of ${pages}.` : ""),
    path: pagePath(basePath, page),
    image: designShareImage(designs[0]),
  });
}

export default async function OccasionPage({ params }) {
  const { occasion, designs: occasionDesigns, page, basePath } = await load(params);
  const current = paginate(occasionDesigns, page);
  const designs = current.items.map(toDesignSummary);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Occasions", href: "/occasions" },
    { label: occasion.name, href: `/occasions/${occasion.slug}` },
  ];
  const within = linksWithin(occasionDesigns);

  return (
    <>
      <JsonLd
        data={collectionPageJsonLd({
          path: pagePath(basePath, page),
          name: `${occasion.name} ${familyWording(occasionDesigns)} designs`,
          description: (await generateMetadata({ params })).description,
          crumbs,
          items: current.items,
          start: current.start,
        })}
      />
      <PageHeader
        breadcrumbs={crumbs}
        eyebrow="Occasion"
        title={`${occasion.name} ${familyWording(occasionDesigns)} designs`}
        description={occasion.summary}
      />
      <Container className="py-10 sm:py-14">
        <h2 className="mb-8 text-3xl">
          {formatDesignCount(occasionDesigns.length)}
          {pageSuffix(page, current.pages)}
        </h2>
        <DesignGrid designs={designs} eagerCount={2} />
        <Pagination basePath={basePath} page={page} pages={current.pages} label={`${occasion.name} pages`} />
        <div className="mt-14 grid gap-10 border-t border-rule pt-10 md:grid-cols-3">
          <LinkList id="style-links" title={`Styles for ${occasion.name}`} links={within.styles} />
          <LinkList id="occasion-links" title="Other occasions" links={otherListings("occasions", occasion.slug)} />
          <LinkList id="collection-links" title="Collections" links={within.collections} />
        </div>
      </Container>
    </>
  );
}
