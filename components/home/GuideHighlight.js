import Link from "next/link";
import ArtworkImage from "@/components/ui/ArtworkImage";
import Container from "@/components/ui/Container";
import TextLink from "@/components/ui/TextLink";
import { designPath } from "@/lib/routes";

/**
 * One documented guide (data/home.json "guide"): its dot grid and first
 * steps, linking to the full guide on the design page. Only designs with a
 * real guide in data/guides.json can be chosen (checked by validation).
 */
export default function GuideHighlight({ design, guide, allGuidesHref }) {
  const preview = guide.steps.slice(0, 3);
  const href = `${designPath(design.slug)}#draw-heading`;
  return (
    <section aria-labelledby="guide-heading" className="py-14 sm:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <p className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
            Step by step
          </p>
          <h2 id="guide-heading" className="mt-2 text-3xl leading-tight sm:text-4xl">
            Draw the {design.title.toLowerCase()}, one stroke at a time
          </h2>
          <p className="mt-4 leading-relaxed text-ink-muted">
            Start from the dot grid, then follow {guide.steps.length} numbered steps traced from the finished line.
          </p>
          <ol className="mt-5 space-y-1 text-ink-muted">
            {guide.steps.map((step, index) => (
              <li key={step.title}>
                <span className="mr-2 font-display text-lg text-terracotta">{index + 1}</span>
                {step.title}
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            <TextLink href={href}>Open this guide</TextLink>
            {allGuidesHref && <TextLink href={allGuidesHref}>All step-by-step guides</TextLink>}
          </div>
        </div>
        <Link href={href} className="group grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:col-span-7">
          {/* Starts the link's name; the captions below complete it. */}
          <span className="sr-only">Open the guide for {design.title}:</span>
          <figure>
            <ArtworkImage image={guide.dotGrid} sizes="(min-width: 1024px) 14vw, (min-width: 640px) 24vw, 50vw" />
            <figcaption className="mt-2 text-sm text-ink-muted">Dot grid</figcaption>
          </figure>
          {preview.map((step, index) => (
            <figure key={step.title}>
              <ArtworkImage image={step.image} sizes="(min-width: 1024px) 14vw, (min-width: 640px) 24vw, 50vw" />
              <figcaption className="mt-2 text-sm text-ink-muted">
                Step {index + 1}: {step.title}
              </figcaption>
            </figure>
          ))}
        </Link>
      </Container>
    </section>
  );
}
