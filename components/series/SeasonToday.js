"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { designPath } from "@/lib/routes";

const noop = () => () => {};
/** Today's date in the visitor's time zone, as YYYY-MM-DD. */
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

/**
 * During a season listed in the series data (e.g. Margazhi), shows which day
 * of it today is and links that day's design. Outside the season, and
 * before hydration, it shows `fallback` instead, so the static page never
 * carries a stale date and nothing shifts. Days past the series length
 * (a 31-day month) link the collection instead.
 */
export default function SeasonToday({ seasons = [], days, unit = "Day", collectionHref, fallback = null, className = "" }) {
  const date = useSyncExternalStore(noop, today, () => null);
  const season = date && seasons.find((item) => date >= item.start && date <= item.end);
  if (!season) return fallback;

  const day = Math.round((Date.parse(date) - Date.parse(season.start)) / 86400000) + 1;
  const entry = days.find((item) => item.day === day);
  return (
    <p className={className}>
      It&rsquo;s {season.name}.{" "}
      {entry ? (
        <Link href={designPath(entry.slug)} className="font-semibold text-terracotta underline-offset-4 hover:underline">
          Today is {unit.toLowerCase()} {day}: {entry.title}
        </Link>
      ) : (
        <Link href={collectionHref} className="font-semibold text-terracotta underline-offset-4 hover:underline">
          Pick any design for today
        </Link>
      )}
    </p>
  );
}
