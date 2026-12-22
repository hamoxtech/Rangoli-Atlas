"use client";

/**
 * Shown when nothing matches. Instead of a dead end, it offers the single
 * changes that would bring designs back, with how many each would show.
 */
export default function EmptyResults({ suggestions, unpublished, onClearAll }) {
  return (
    <div className="bg-dot-grid border border-dashed border-rule px-5 py-12 sm:px-8">
      <div className="mx-auto max-w-lg bg-paper px-4 py-5 text-center">
        <h2 className="text-3xl">No designs match</h2>
        {unpublished.length > 0 && (
          <p className="mt-3 text-ink-muted">
            We haven&apos;t published any {unpublished.join(" or ")} designs yet. Only artwork we have
            permission to share goes into the sketchbook.
          </p>
        )}
        {suggestions.length > 0 ? (
          <>
            <p className="mt-3 text-ink-muted">Try one of these changes:</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-2">
              {suggestions.map((suggestion) => (
                <li key={suggestion.key}>
                  <button
                    type="button"
                    onClick={suggestion.apply}
                    className="inline-flex min-h-11 items-center border border-ink/25 bg-paper-raised px-4 text-sm font-semibold hover:border-ink"
                  >
                    {suggestion.label}
                    <span className="ml-1.5 font-normal text-ink-muted">({suggestion.count})</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 text-ink-muted">Try fewer filters or a shorter search.</p>
        )}
        <button
          type="button"
          onClick={onClearAll}
          className="mt-6 inline-flex min-h-12 items-center bg-terracotta px-6 text-[0.95rem] font-semibold text-white hover:bg-terracotta-strong"
        >
          Clear search and filters
        </button>
      </div>
    </div>
  );
}
