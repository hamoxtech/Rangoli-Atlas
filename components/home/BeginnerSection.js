import DesignGrid from "@/components/designs/DesignGrid";
import Container from "@/components/ui/Container";
import TextLink from "@/components/ui/TextLink";

export default function BeginnerSection({ title, intro, steps, designs }) {
  return (
    <section aria-labelledby="beginner-heading" className="border-y border-rule bg-paper-raised py-14 sm:py-20">
      <Container className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
            New to kolam?
          </p>
          <h2 id="beginner-heading" className="mt-2 text-3xl leading-tight sm:text-4xl">
            {title}
          </h2>
          <p className="mt-4 leading-relaxed text-ink-muted">{intro}</p>
          <ol className="mt-8 space-y-6">
            {steps.map((step, index) => (
              <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-3">
                <span
                  aria-hidden="true"
                  className="font-display text-3xl leading-none text-terracotta italic"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-sans text-base font-semibold">{step.title}</h3>
                  <p className="mt-1 leading-relaxed text-ink-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <TextLink href="/designs?difficulty=beginner" className="mt-6">
            See all beginner designs
          </TextLink>
        </div>
        <div className="lg:col-span-7">
          <DesignGrid designs={designs} columns={3} />
        </div>
      </Container>
    </section>
  );
}
