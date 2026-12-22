"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { useFavourites } from "@/hooks/useFavourites";

/** Header heart icon with a live count of saved designs. */
export default function FavouritesLink({ href, label }) {
  const { favourites, isReady } = useFavourites();
  const count = isReady ? favourites.length : 0;

  return (
    <Link
      href={href}
      aria-label={count > 0 ? `${label} (${count})` : label}
      className="relative inline-flex size-11 items-center justify-center text-ink hover:text-terracotta"
    >
      <Icon name="heart" filled={count > 0} className="size-[1.35rem]" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1.5 right-1 min-w-[1.1rem] rounded-full bg-terracotta px-1 text-center text-[0.65rem] leading-[1.1rem] font-semibold text-white"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
