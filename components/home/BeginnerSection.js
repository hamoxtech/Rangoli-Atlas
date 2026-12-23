import DesignGrid from "@/components/designs/DesignGrid";
import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";

/** Small dot-grid pictures for the three steps (decorative). */
function StepIcon({ name }) {
  const dot = (x, y, r = 2.2) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="currentColor" />;
  const grid = (n, gap, start) =>
    Array.from({ length: n * n }, (_, i) => dot(start + (i % n) * gap, start + Math.floor(i / n) * gap, n > 3 ? 1.6 : 2.2));
  return (
    <svg viewBox="0 0 40 40" className="size-10 shrink-0 text-terracotta" aria-hidden="true">
      {name === "grow" ? grid(5, 7, 6) : grid(3, 12, 8)}
      {name === "line" && (
        <path
          d="M14 8 Q20 2 26 8 L32 14 Q38 20 32 26 L26 32 Q20 38 14 32 L8 26 Q2 20 8 14 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="text-maroon"
        />
      )}
    </svg>
  );
}

/**
 * A short introduction for first-time kolam artists: three steps, a few
 * hand-picked beginner kolams (data/home.json) and one link to the full
 * beginner collection. Kept smaller than the artwork sections around it.
 */
export default function BeginnerSection({ title, intro, steps, designs }) {
  return (
    <section aria-labelledby="beginner-heading" className="border-y border-rule bg-paper-raised py-12 sm:py-16">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <p className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-mustard" aria-hidden="true" />
            Learn
          </p>
          <h2 id="beginner-heading" className="mt-2 text-3xl leading-tight sm:text-4xl">
            {title}
          </h2>
          <p className="mt-3 leading-relaxed text-ink-muted">{intro}</p>
          <ol className="mt-6 space-y-4">
            {steps.map((step, index) => (
              <li key={step.title} className="flex items-center gap-4">
                <StepIcon name={step.icon} />
                <p className="leading-snug">
                  <span className="font-semibold">
                    {index + 1}. {step.title}
                  </span>
                  <span className="block text-sm text-ink-muted">{step.body}</span>
                </p>
              </li>
            ))}
          </ol>
          <ButtonLink href="/collections/beginner" className="mt-8">
            Explore Beginner Designs
          </ButtonLink>
        </div>
        <div className="lg:col-span-8">
          <h3 className="sr-only">Beginner kolams to start with</h3>
          <DesignGrid designs={designs} columns={4} showGuide headingLevel={4} />
        </div>
      </Container>
    </section>
  );
}
