import Link from "next/link";
import ArtworkImage from "@/components/ui/ArtworkImage";
import ButtonLink, { BUTTON_BASE, BUTTON_VARIANTS } from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import FeatureGrid from "@/components/ui/FeatureGrid";
import { SITE } from "@/constants/site";
import { cardImage } from "@/lib/artwork";
import { getAboutContent } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { designPath } from "@/lib/routes";

export const metadata = pageMetadata({
  title: "About the collection",
  description:
    "Rangoli Atlas is a curated collection of Kolam and Rangoli designs across styles, occasions and skill levels. What you'll find here, and how to share ideas.",
  path: "/about",
});

const textLink = "text-terracotta underline decoration-terracotta/40 underline-offset-4 hover:decoration-terracotta";

export default function AboutPage() {
  const about = getAboutContent();
  const [lead, ...rest] = about.artwork;

  return (
    <>
      <section aria-labelledby="about-heading" className="border-b border-rule">
        <Container className="grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
              About
            </p>
            <h1 id="about-heading" className="mt-4 text-[2.6rem] leading-[1.02] sm:text-6xl">
              {about.title}
            </h1>
            <h2 className="mt-5 font-display text-2xl text-terracotta sm:text-3xl">{about.tagline}</h2>
            {about.intro.map((paragraph) => (
              <p key={paragraph.slice(0, 32)} className="mt-4 max-w-xl text-lg leading-relaxed text-ink-muted">
                {paragraph}
              </p>
            ))}
            <div className="mt-8">
              <ButtonLink href="/designs">Explore Designs</ButtonLink>
            </div>
          </div>

          {lead && (
            // Real designs from the atlas, each linking to its page.
            <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:col-span-6">
              <Link href={designPath(lead.slug)} className="col-span-2 row-span-2 block border border-rule bg-paper-raised p-2 hover:border-ink/30">
                <ArtworkImage image={cardImage(lead)} preload sizes="(min-width: 1024px) 30vw, 62vw" />
              </Link>
              {rest.map((design) => (
                <Link key={design.slug} href={designPath(design.slug)} className="block border border-rule bg-paper-raised p-1.5 hover:border-ink/30">
                  <ArtworkImage image={cardImage(design)} sizes="(min-width: 1024px) 15vw, 30vw" />
                </Link>
              ))}
            </div>
          )}
        </Container>
      </section>

      <FeatureGrid id="features-heading" title={about.features.title} items={about.features.items} />

      <section aria-labelledby="community-heading" className="border-t border-rule bg-paper-raised py-12 sm:py-16">
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-14">
          <h2 id="community-heading" className="text-3xl leading-tight sm:text-4xl lg:col-span-4">
            {about.community.title}
          </h2>
          <div className="max-w-2xl lg:col-span-8">
            {about.community.body.map((paragraph, index) => (
              <p
                key={paragraph.slice(0, 32)}
                className={`${index === 0 ? "" : "mt-4"} text-lg leading-relaxed ${index === 0 ? "font-display text-2xl text-ink" : "text-ink-muted"}`}
              >
                {paragraph}
              </p>
            ))}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/designs">Explore Designs</ButtonLink>
              {SITE.contactEmail && (
                <a href={`mailto:${SITE.contactEmail}?subject=${encodeURIComponent("Suggestion for Rangoli Atlas")}`} className={`${BUTTON_BASE} ${BUTTON_VARIANTS.secondary}`}>
                  Send a suggestion
                </a>
              )}
            </div>
          </div>
        </Container>
      </section>

      <Container className="space-y-8 py-10 sm:py-14">
        {SITE.contactEmail && (
          <section id="contact" aria-labelledby="contact-heading" className="max-w-2xl scroll-mt-24">
            <h2 id="contact-heading" className="text-2xl font-semibold">Contact</h2>
            <p className="mt-3 text-lg leading-relaxed text-ink-muted">
              For suggestions, questions, submissions, or if a design was published without your permission, email{" "}
              <a href={`mailto:${SITE.contactEmail}`} className={textLink}>
                {SITE.contactEmail}
              </a>
              . Designs published without permission will be removed.
            </p>
          </section>
        )}
        <p className="max-w-2xl text-ink-muted">
          Every design page names who made the design and how it may be used. See the{" "}
          <Link href="/terms" className={textLink}>terms of use</Link> for credits and licences, and the{" "}
          <Link href="/privacy" className={textLink}>privacy page</Link> for what is stored on your device.
        </p>
      </Container>
    </>
  );
}
