import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";

/** Closing call to action when submissions are open (NEXT_PUBLIC_CONTACT_EMAIL set). */
export default function SubmitDesignCta() {
  return (
    <section aria-labelledby="submit-heading" className="bg-maroon text-paper">
      <Container className="py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="eyebrow !text-paper/70">Share your work</p>
          <h2 id="submit-heading" className="mt-3 text-4xl leading-tight sm:text-5xl">
            Draw kolam or rangoli? Add your design to the atlas.
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-paper/80">
            Send a photo or drawing of your own work. Every published design is credited to the person who made it.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/submit" variant="light">
              Submit a design
            </ButtonLink>
            <ButtonLink href="/designs" variant="outlineLight">
              Explore Designs
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
