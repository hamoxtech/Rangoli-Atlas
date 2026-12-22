import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Container from "@/components/ui/Container";

/**
 * Title block shared by every inner page. Renders the page's only <h1>, and
 * an optional breadcrumb trail ([{ label, href }], current page last).
 */
export default function PageHeader({ eyebrow, title, description, breadcrumbs, children }) {
  return (
    <header className="border-b border-rule">
      <Container className="py-10 sm:py-14">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} className="mb-6" />}
        {eyebrow && (
          <p className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-3 max-w-3xl text-4xl leading-[1.05] sm:text-6xl">{title}</h1>
        {description && (
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-muted">{description}</p>
        )}
        {children}
      </Container>
    </header>
  );
}
