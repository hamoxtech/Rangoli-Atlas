import Image from "next/image";
import Icon from "@/components/ui/Icon";
import Container from "@/components/ui/Container";

const GUIDE_IMAGE_SIZES = "(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 100vw";

/**
 * "Draw it yourself": the dot grid on its own (printable), then numbered
 * steps that build the line up stage by stage. Only rendered for designs
 * whose structure is documented in data/guides.json.
 */
export default function DrawingGuide({ guide, title, dots }) {
  const { dotGrid, steps } = guide;

  return (
    <section aria-labelledby="draw-heading" className="border-t border-rule bg-paper-raised py-12 sm:py-16">
      <Container>
        <p className="eyebrow">Draw it yourself</p>
        <h2 id="draw-heading" className="scroll-mt-24 mt-2 text-3xl sm:text-4xl">
          {steps.length + (dotGrid ? 1 : 0)} steps to draw the {title.toLowerCase()}
        </h2>

        {dotGrid && (
          <div className="mt-8 grid items-center gap-6 sm:grid-cols-[minmax(0,18rem)_1fr] sm:gap-10">
            <figure className="border border-rule bg-[#fbf8f2]">
              <Image
                src={dotGrid.src}
                alt={dotGrid.alt}
                width={dotGrid.width}
                height={dotGrid.height}
                sizes="(min-width: 640px) 18rem, 100vw"
                unoptimized
                className="aspect-square w-full"
              />
            </figure>
            <div>
              <h3 className="text-2xl">
                <span className="text-terracotta">1.</span> Set out the dot grid
              </h3>
              <p className="mt-2 max-w-prose leading-relaxed text-ink-muted">{dotGrid.caption}</p>
              <a
                href={dotGrid.src}
                download={dotGrid.src.split("/").slice(-2).join("-")}
                data-track="download_dot_grid"
                className="mt-4 inline-flex min-h-11 items-center gap-2 font-medium text-terracotta underline-offset-4 hover:underline"
              >
                <Icon name="download" className="size-4" />
                Download the {dots}-dot grid to print
              </a>
            </div>
          </div>
        )}

        <ol className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.image?.src ?? step.title}>
              {step.image && (
                <div className="border border-rule bg-[#fbf8f2]">
                  <Image
                    src={step.image.src}
                    alt={step.image.alt}
                    width={step.image.width}
                    height={step.image.height}
                    sizes={GUIDE_IMAGE_SIZES}
                    loading="lazy"
                    unoptimized
                    className="aspect-square w-full"
                  />
                </div>
              )}
              <h3 className="mt-4 text-xl">
                <span className="text-terracotta">{index + (dotGrid ? 2 : 1)}.</span> {step.title}
              </h3>
              <p className="mt-1 leading-relaxed text-ink-muted">{step.body}</p>
            </li>
          ))}
        </ol>

        {guide.source === "generated" && (
          <p className="mt-10 max-w-prose text-sm leading-relaxed text-ink-muted">
            These diagrams are drawn from the design&rsquo;s own lines, so every stage matches the finished artwork.
            The new lines in each step are shown in red, the ones already drawn in grey.
          </p>
        )}
      </Container>
    </section>
  );
}
