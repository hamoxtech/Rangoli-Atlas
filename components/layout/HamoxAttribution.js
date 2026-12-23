import { SITE } from "@/constants/site";

/**
 * Small studio credit for the footer's bottom row: the name as a link with
 * the tagline beside it, on one line so the row stays one line tall. Text
 * only, in the site's muted footer style, so it never competes with the
 * Rangoli Atlas branding. Uses the global terracotta :focus-visible ring.
 */
export default function HamoxAttribution({ credit = SITE.builtBy, className = "" }) {
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 text-sm text-ink-muted sm:flex-nowrap ${className}`}>
      <a
        href={credit.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-10 items-center font-semibold tracking-[0.14em] transition-colors hover:text-terracotta"
      >
        {credit.name}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <span className="text-xs">{credit.tagline}</span>
    </p>
  );
}
