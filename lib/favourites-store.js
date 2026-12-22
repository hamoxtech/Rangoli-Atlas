import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@/constants/storage";

/**
 * Tiny external store over localStorage for saved design slugs.
 * Shared by every component through hooks/useFavourites.js so all of them
 * update together, including across browser tabs (via the "storage" event).
 */
const KEY = STORAGE_KEYS.favourites;
const EMPTY = Object.freeze([]);
const listeners = new Set();

let cachedRaw;
let cachedValue = EMPTY;

let migrated = false;

/** One-time move of saved designs from a pre-rename key to the current one. */
function migrateLegacyKeys(storage) {
  migrated = true;
  if (storage.getItem(KEY) !== null) return;
  for (const legacy of LEGACY_STORAGE_KEYS.favourites) {
    const value = storage.getItem(legacy);
    if (value !== null) {
      storage.setItem(KEY, value);
      storage.removeItem(legacy);
      return;
    }
  }
}

function readRaw() {
  try {
    if (!migrated) migrateLegacyKeys(window.localStorage);
    return window.localStorage.getItem(KEY);
  } catch {
    // Private mode or storage disabled: behave as an empty list.
    return null;
  }
}

function parse(raw) {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((slug) => typeof slug === "string") : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Returns a stable array reference until the stored value changes. */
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

/** Writes the list. Returns false if the browser refused to store it. */
function write(slugs) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(slugs));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

export function addFavourite(slug) {
  const current = getSnapshot();
  return current.includes(slug) ? true : write([...current, slug]);
}

export function removeFavourite(slug) {
  return write(getSnapshot().filter((saved) => saved !== slug));
}
