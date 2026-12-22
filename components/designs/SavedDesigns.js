"use client";

import DesignGrid from "@/components/designs/DesignGrid";
import ButtonLink from "@/components/ui/ButtonLink";
import EmptyState from "@/components/ui/EmptyState";
import { useFavourites } from "@/hooks/useFavourites";

/**
 * Resolves saved slugs (from localStorage) against the catalogue passed in
 * by the server page. Slugs for designs that no longer exist are ignored.
 */
export default function SavedDesigns({ catalogue }) {
  const { favourites, isReady } = useFavourites();

  if (!isReady) {
    return <p className="text-ink-muted">Loading your saved designs…</p>;
  }

  const saved = favourites
    .map((slug) => catalogue.find((design) => design.slug === slug))
    .filter(Boolean);

  if (saved.length === 0) {
    return (
      <EmptyState
        title="Nothing saved yet"
        action={<ButtonLink href="/designs">Browse designs</ButtonLink>}
      >
        Tap the heart on any design to keep it here. Saved designs stay in this browser on this
        device. No account needed.
      </EmptyState>
    );
  }

  return (
    <>
      <p className="mb-6 text-ink-muted">
        {saved.length} saved {saved.length === 1 ? "design" : "designs"}, stored in this browser.
      </p>
      <DesignGrid designs={saved} />
    </>
  );
}
