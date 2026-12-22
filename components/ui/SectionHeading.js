import TextLink from "@/components/ui/TextLink";

/** Eyebrow, serif heading and optional "view all" link for a page section. */
export default function SectionHeading({ id, eyebrow, title, description, action }) {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h2 id={id} className="mt-2 text-3xl leading-tight sm:text-4xl">
          {title}
        </h2>
        {description && <p className="mt-3 leading-relaxed text-ink-muted">{description}</p>}
      </div>
      {action && <TextLink href={action.href}>{action.label}</TextLink>}
    </div>
  );
}
