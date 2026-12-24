import { notFound } from "next/navigation";
import SubgroupLinks from "@/components/ui/SubgroupLinks";
import SeriesLanding from "@/components/series/SeriesLanding";
import ProseSections from "@/components/ui/ProseSections";
import DesignGrid from "@/components/designs/DesignGrid";
import Container from "@/components/ui/Container";
import JsonLd from "@/components/ui/JsonLd";
import LinkList from "@/components/ui/LinkList";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import { pageSegments, paginate, pagePath, pageSuffix, parsePageSegment } from "@/lib/pagination";
import {
  getCollectionSubgroups,
  getCollection,
  getCollections,
  linksWithin,
  otherListings,
  toDesignSummary,
} from "@/lib/data";
import { collectionPageJsonLd, designShareImage, pageMetadata, withCount } from "@/lib/metadata";
import { designPath } from "@/lib/routes";

/** Only collections that pass the publishing rules in lib/catalogue.js, split into /page/N when large. */
export function generateStaticParams() {
  return getCollections().flatMap((collection) =>
    pageSegments(collection.count).map((page) => ({ slug: collection.slug, page })),
  );
}

async function load(params) {
  const { slug, page } = await params;
  const collection = getCollection(slug);
  if (!collection) notFound();
  const number = parsePageSegment(page, collection.count);
  if (!number) notFound();
  return { collection, page: number, basePath: `/collections/${collection.slug}` };
}

export async function generateMetadata({ params }) {
  const { collection, page, basePath } = await load(params);
  const { pages } = paginate(collection.designs, page);
  return pageMetadata({
    title: `${collection.seo?.title ?? collection.title}${pageSuffix(page, pages)}`,
    description: page === 1 && collection.seo?.description ? collection.seo.description : withCount(collection.description, collection.count, "designs", page > 1 ? 145 : 160) + (page > 1 ? ` Page ${page} of ${pages}.` : ""),
    path: pagePath(basePath, page),
    image: designShareImage(collection.designs[0]),
  });
}

export default async function CollectionPage({ params }) {
  const { collection, page, basePath: path } = await load(params);
  const current = paginate(collection.designs, page);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Collections", href: "/collections" },
    { label: collection.name, href: path },
  ];
  const within = linksWithin(collection.designs);
  const [lead, ...more] = collection.intro;
  const jsonLd = (
    <JsonLd
      data={collectionPageJsonLd({
        path: pagePath(path, page),
        name: collection.title,
        description: (await generateMetadata({ params })).description,
        crumbs,
        items: current.items,
        start: current.start,
      })}
    />
  );

  // Day-by-day series (e.g. 30 Days of Margazhi) have their own layout.
  if (collection.series) {
    return (
      <>
        {jsonLd}
        <SeriesLanding collection={collection} crumbs={crumbs} />
      </>
    );
  }

  return (
    <>
      {jsonLd}
      <PageHeader breadcrumbs={crumbs} eyebrow="Collection" title={collection.title} description={lead}>
        {more.map((paragraph) => (
          <p key={paragraph.slice(0, 32)} className="mt-3 max-w-2xl leading-relaxed text-ink-muted">{paragraph}</p>
        ))}
      </PageHeader>
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-12">
        <section aria-labelledby="designs-heading" className="lg:col-span-8">
          <h2 id="designs-heading" className="mb-8 text-3xl">
            {collection.count} {collection.count === 1 ? "design" : "designs"}
            {pageSuffix(page, current.pages)}
          </h2>
          <DesignGrid designs={current.items.map(toDesignSummary)} columns={3} eagerCount={2} />
          <Pagination basePath={path} page={page} pages={current.pages} label={`${collection.name} pages`} />
          {page === 1 && collection.about?.length > 0 && (
            <div className="mt-16 border-t border-rule pt-12">
              <ProseSections sections={collection.about} />
            </div>
          )}
        </section>
        <aside className="space-y-10 lg:col-span-4">
          <SubgroupLinks id="part-links" title="Inside this collection" groups={getCollectionSubgroups(collection)} />
          {collection.tips?.length > 0 && (
            <section aria-labelledby="tips-heading">
              <h2 id="tips-heading" className="text-2xl">Tips</h2>
              <ul className="mt-4 list-disc space-y-3 pl-5 leading-relaxed text-ink-muted marker:text-terracotta">
                {collection.tips.map((tip) => <li key={tip}>{tip}</li>)}
              </ul>
            </section>
          )}
          <LinkList id="occasion-links" title="By occasion" links={within.occasions} />
          <LinkList id="style-links" title="By style" links={within.styles} />
          <LinkList id="collection-links" title="Other collections" links={otherListings("collections", collection.slug)} />
        </aside>
      </Container>
    </>
  );
}
