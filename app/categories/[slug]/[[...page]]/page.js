import { notFound } from "next/navigation";
import DesignGrid from "@/components/designs/DesignGrid";
import Container from "@/components/ui/Container";
import JsonLd from "@/components/ui/JsonLd";
import LinkList from "@/components/ui/LinkList";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import { pageSegments, paginate, pagePath, pageSuffix, parsePageSegment } from "@/lib/pagination";
import {
  getCategory,
  getCategoryOverview,
  getDesign,
  getDesignsByCategory,
  getFamilies,
  getPublishedCategories,
  isCategoryPublished,
  linksWithin,
  toDesignSummary,
} from "@/lib/data";
import { collectionPageJsonLd, designShareImage, pageMetadata, withCount } from "@/lib/metadata";
import { designPath } from "@/lib/routes";

/**
 * Only styles with designs get pages (lib/catalogue.js); others 404. Large
 * styles are split into /page/2, /page/3… (lib/pagination.js).
 */
export function generateStaticParams() {
  return getPublishedCategories().flatMap((category) =>
    pageSegments(getDesignsByCategory(category.slug).length).map((page) => ({ slug: category.slug, page })),
  );
}

async function load(params) {
  const { slug, page } = await params;
  const category = getCategory(slug);
  if (!category || !isCategoryPublished(slug)) notFound();
  const designs = getDesignsByCategory(category.slug);
  const number = parsePageSegment(page, designs.length);
  if (!number) notFound();
  return { category, designs, page: number, basePath: `/categories/${category.slug}` };
}

export async function generateMetadata({ params }) {
  const { category, designs, page, basePath } = await load(params);
  const { pages } = paginate(designs, page);
  const cover = category.image?.design ? getDesign(category.image.design) : designs[0];
  return pageMetadata({
    title: `${category.seo?.title ?? `${category.name} designs`}${pageSuffix(page, pages)}`,
    description: page === 1 && category.seo?.description ? category.seo.description : withCount(category.summary, designs.length, `${category.name} designs`, page > 1 ? 145 : 160) + (page > 1 ? ` Page ${page} of ${pages}.` : ""),
    path: pagePath(basePath, page),
    ...(cover && { image: designShareImage(cover) }),
  });
}

export default async function CategoryPage({ params }) {
  const { category, designs: categoryDesigns, page, basePath } = await load(params);
  const current = paginate(categoryDesigns, page);
  const designs = current.items.map(toDesignSummary);
  const family = getFamilies().find((item) => item.slug === category.family);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Categories", href: "/categories" },
    { label: category.name, href: `/categories/${category.slug}` },
  ];
  const within = linksWithin(categoryDesigns);
  const overview = getCategoryOverview(category.slug);
  const featured = page === 1 ? overview.featured.map(toDesignSummary) : [];
  const browse = [
    { id: "group-links", title: `Kinds of ${category.name.toLowerCase()}`, links: overview.groups },
    { id: "difficulty-links", title: "By difficulty", links: overview.refine.difficulty },
    { id: "palette-links", title: "White or colour", links: overview.refine.palette },
  ].filter((list) => list.links.length > 0);

  return (
    <>
      <JsonLd
        data={collectionPageJsonLd({
          path: pagePath(basePath, page),
          name: `${category.name} designs`,
          description: (await generateMetadata({ params })).description,
          crumbs,
          items: current.items,
          start: current.start,
        })}
      />
      <PageHeader breadcrumbs={crumbs} eyebrow={family.name} title={category.name} description={category.description}>
        {category.aliases?.length > 0 && (
          <p className="mt-4 text-sm text-ink-muted">Also known as {category.aliases.join(", ")}</p>
        )}
      </PageHeader>
      {page === 1 && (featured.length > 0 || browse.length > 0) && (
        <Container className="border-b border-rule py-12 sm:py-14">
          {browse.length > 0 && (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {browse.map((list) => <LinkList key={list.id} {...list} />)}
            </div>
          )}
          {featured.length > 0 && (
            <section aria-labelledby="featured-heading" className={browse.length > 0 ? "mt-12" : ""}>
              <h2 id="featured-heading" className="mb-8 text-3xl">Featured {category.name.toLowerCase()}</h2>
              <DesignGrid designs={featured} columns={3} eagerCount={3} />
            </section>
          )}
        </Container>
      )}
      <Container className="grid gap-12 py-12 sm:py-16 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="mb-8 text-3xl">
            {page === 1 ? `All ${categoryDesigns.length} ${category.name.toLowerCase()} designs` : `${category.name} designs${pageSuffix(page, current.pages)}`}
          </h2>
          <DesignGrid designs={designs} columns={3} eagerCount={featured.length > 0 ? 0 : 2} />
          <Pagination basePath={basePath} page={page} pages={current.pages} label={`${category.name} pages`} />
        </div>
        <aside className="space-y-10 lg:col-span-4">
          {category.howTo?.length > 0 && (
            <section aria-labelledby="how-heading">
              <h2 id="how-heading" className="text-2xl">How to draw it</h2>
              <ol className="mt-4 list-decimal space-y-3 pl-5 leading-relaxed text-ink-muted marker:text-terracotta">
                {category.howTo.map((step) => <li key={step}>{step}</li>)}
              </ol>
            </section>
          )}
          <LinkList id="occasion-links" title={`${category.name} by occasion`} links={within.occasions} />
          <LinkList id="style-links" title="Related styles" links={overview.related} />
          <LinkList id="collection-links" title="Collections" links={within.collections} />
        </aside>
      </Container>
    </>
  );
}
