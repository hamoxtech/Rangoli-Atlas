import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";

export default function SketchbookCta() {
  return (
    <section aria-labelledby="sketchbook-heading" className="relative overflow-hidden bg-maroon text-paper">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-25 [background-image:radial-gradient(var(--mustard)_1.2px,transparent_1.2px)] [background-size:28px_28px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
      />
      <Container className="relative py-16 sm:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow !text-paper/70">Your sketchbook</p>
          <h2 id="sketchbook-heading" className="mt-3 text-4xl leading-tight sm:text-5xl">
            Keep the designs you love. Draw them tomorrow morning.
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-paper/80">
            Every design downloads as a free SVG you can print or zoom on your phone. Tap the heart to
            keep it in your saved list on this device.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/designs" variant="light">
              Explore Designs
            </ButtonLink>
            <ButtonLink href="/favourites" variant="outlineLight">
              View saved designs
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
