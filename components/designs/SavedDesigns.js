"use client";

import { Suspense, use } from "react";
import DesignGrid from "@/components/designs/DesignGrid";
import ButtonLink from "@/components/ui/ButtonLink";
import EmptyState from "@/components/ui/EmptyState";
import { useFavourites } from "@/hooks/useFavourites";
import { loadSearchIndex } from "@/lib/search-index";

const LOADING = <p className="text-ink-muted">Loading your saved designs…</p>;

/**
 * Saved designs: slugs from localStorage, resolved against the static design
 * index (fetched only when something is saved). Slugs for designs that no
 * longer exist are ignored.
 */
export default function SavedDesigns() {
  const { favourites, isReady } = useFavourites();

  if (!isReady) return LOADING;

  if (favourites.length === 0) {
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
    <Suspense fallback={LOADING}>
      <SavedList slugs={favourites} />
    </Suspense>
  );
}

function SavedList({ slugs }) {
  const records = use(loadSearchIndex());
  if (!records) {
    return (
      <EmptyState title="Saved designs couldn’t be loaded" action={<ButtonLink href="/favourites">Try again</ButtonLink>}>
        Your list is safe in this browser. Loading the designs needs a connection the first time.
      </EmptyState>
    );
  }
  const bySlug = new Map(records.map((record) => [record.slug, record]));
  const saved = slugs.map((slug) => bySlug.get(slug)).filter(Boolean);
  if (saved.length === 0) {
    return (
      <EmptyState title="Your saved designs are no longer in the atlas" action={<ButtonLink href="/designs">Browse designs</ButtonLink>}>
        They may have been renamed or removed.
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
