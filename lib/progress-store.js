import { STORAGE_KEYS } from "@/constants/storage";

/**
 * Tiny external store over localStorage for series progress: which designs
 * a visitor has marked as completed, per series collection. Only an explicit
 * "Mark as completed" adds a design; viewing a page never does.
 * Same shape as lib/favourites-store.js, so it is hydration-safe through
 * useSyncExternalStore and stays in sync across tabs.
 */
const KEY = STORAGE_KEYS.progress;
const EMPTY = Object.freeze({});
const listeners = new Set();

let cachedRaw;
let cachedValue = EMPTY;

function readRaw() {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw) {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return EMPTY;
    const clean = {};
    for (const [series, slugs] of Object.entries(value)) {
      if (Array.isArray(slugs)) clean[series] = slugs.filter((slug) => typeof slug === "string");
    }
    return clean;
  } catch {
    return EMPTY;
  }
}

/** Stable object reference until the stored value changes. */
export function getSnapshot() {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parse(raw);
  }
  return cachedValue;
}

export function getServerSnapshot() {
  return EMPTY;
}

export function subscribe(listener) {
  listeners.add(listener);
  const onStorage = (event) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function write(value) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

/** Marks or unmarks one design in a series. Returns false if storage is blocked. */
export function setCompleted(series, slug, done) {
  const current = getSnapshot();
  const list = current[series] ?? [];
  if (done === list.includes(slug)) return true;
  return write({ ...current, [series]: done ? [...list, slug] : list.filter((item) => item !== slug) });
}

/** Clears one series' progress. */
export function resetSeries(series) {
  const { [series]: _removed, ...rest } = getSnapshot();
  return write(rest);
}
