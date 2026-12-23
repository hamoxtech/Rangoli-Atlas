"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { useFavourites } from "@/hooks/useFavourites";

/**
 * Save / unsave toggle with immediate visual and screen-reader feedback.
 * "icon" sits over artwork; "labelled" is the full-width button on a design page.
 */
export default function FavouriteButton({ slug, title, variant = "icon" }) {
  const { isFavourite, isReady, toggleFavourite } = useFavourites();
  const [status, setStatus] = useState("");
  const saved = isFavourite(slug);

  function handleClick() {
    const ok = toggleFavourite(slug);
    if (!ok) setStatus("Couldn't save: your browser is blocking storage.");
    else setStatus(saved ? `Removed ${title} from saved designs` : `Saved ${title}`);
  }

  const announcer = (
    <span className="sr-only" role="status" aria-live="polite">
      {status}
    </span>
  );

  if (variant === "labelled") {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          disabled={!isReady}
          aria-pressed={saved}
          data-track={saved ? "unsave_design" : "save_design"}
          data-track-design={slug}
          className={`inline-flex min-h-12 items-center justify-center gap-2 border px-5 whitespace-nowrap text-[0.95rem] font-semibold transition-colors disabled:opacity-50 ${
            saved
              ? "border-terracotta bg-terracotta/10 text-terracotta-strong"
              : "border-ink/25 text-ink hover:border-ink"
          }`}
        >
          <Icon name="heart" filled={saved} />
          {saved ? "Saved" : "Save design"}
        </button>
        {announcer}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={!isReady}
        aria-pressed={saved}
          data-track={saved ? "unsave_design" : "save_design"}
          data-track-design={slug}
        aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`}
        className={`inline-flex size-11 items-center justify-center rounded-full shadow-sm transition-[color,background-color,transform] active:scale-90 disabled:opacity-60 ${
          saved ? "bg-terracotta text-white" : "bg-paper/90 text-ink hover:text-terracotta"
        }`}
      >
        <Icon name="heart" filled={saved} />
      </button>
      {announcer}
    </>
  );
}
