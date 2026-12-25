/**
 * When to offer "Keep Rangoli Atlas close!" (components/pwa/InstallPrompt.js).
 * Pure functions, so the rules are unit-tested; the component supplies the
 * browser facts.
 */

export const INSTALL_RULES = {
  // Engagement: several pages, or a couple of designs, and some time spent.
  minPages: 3,
  minDesigns: 2,
  minSeconds: 30,
  // After "Maybe Later", wait this long before offering again.
  cooldownDays: 30,
};

const DAY = 24 * 60 * 60 * 1000;

/** Adds a path to this visit's record (distinct paths, in order). */
export function recordVisit(visit, path, now) {
  const current = visit && Array.isArray(visit.pages) && typeof visit.start === "number" ? visit : { start: now, pages: [] };
  return current.pages.includes(path) ? current : { ...current, pages: [...current.pages, path] };
}

/** Has the visitor engaged enough? Returns ms still to wait (0 = now), or null if not yet by pages. */
export function engagementWait(visit, now, rules = INSTALL_RULES) {
  if (!visit) return null;
  const designs = visit.pages.filter((path) => path.startsWith("/kolam/")).length;
  if (visit.pages.length < rules.minPages && designs < rules.minDesigns) return null;
  return Math.max(0, visit.start + rules.minSeconds * 1000 - now);
}

/** Not installed, and not dismissed within the cooldown. */
export function allowedByHistory(saved, now, rules = INSTALL_RULES) {
  if (saved?.installed) return false;
  if (typeof saved?.dismissedAt === "number" && now - saved.dismissedAt < rules.cooldownDays * DAY) return false;
  return true;
}

/**
 * Safari on iPhone or iPad, where installing is Share → Add to Home Screen
 * and there is no install event. iPadOS reports itself as a Mac with touch.
 * Other iOS browsers (Chrome, Firefox, Edge…) are left out: their menus differ.
 */
export function isIosSafari({ userAgent = "", platform = "", maxTouchPoints = 0 }) {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
  if (!ios) return false;
  return /Safari\//.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|YaBrowser|DuckDuckGo/.test(userAgent);
}
