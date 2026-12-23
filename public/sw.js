/*
 * Rangoli Atlas service worker. Hand-written, no dependencies.
 *
 * Pages (HTML navigations): network first. The network copy is always shown
 * when online, so new designs and edits appear immediately; the cached copy
 * is only used offline, then /offline as a last resort.
 *
 * Assets: /_next/static (hashed and immutable, including fonts) is served
 * from cache once stored. Artwork and icons are served from cache and
 * refreshed in the background, so a corrected file shows on the next visit.
 *
 * The design index (/search-index.json), which powers Explore search and
 * Saved designs, is network first like pages: always current online, and
 * kept for offline use once Explore or Saved has loaded it. It is not
 * precached, since it grows with the library and most visits never need it.
 *
 * Everything else, including Next.js client-navigation data (RSC requests),
 * goes straight to the network. If that fails offline, Next.js falls back to
 * a full page load, which this worker answers from the page cache.
 *
 * Both caches are capped (60 pages, 300 files) and entries older than 30
 * days are dropped, so they can't grow without limit or go stale forever. Bump VERSION to
 * drop every cache after a breaking change.
 */
const VERSION = "v6";
const PAGE_CACHE = `pages-${VERSION}`;
const ASSET_CACHE = `assets-${VERSION}`;
const OFFLINE_URL = "/offline";
const SHELL_PAGES = ["/", OFFLINE_URL];
const SEARCH_INDEX = "/search-index.json";
const SHELL_FILES = ["/manifest.webmanifest", "/icon.svg", "/icons/icon-192.png", "/icons/icon-512.png"];
const MAX_PAGES = 60;
const MAX_ASSETS = 300;
// Offline copies older than this are dropped rather than shown indefinitely.
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function isAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/artwork/") ||
    // Design images: the generated files, and their resized copies from the
    // image optimiser. Served from cache, refreshed in the background, so a
    // regenerated image appears on the next visit.
    url.pathname.startsWith("/images/") ||
    url.pathname === "/_next/image" ||
    url.pathname.startsWith("/icons/")
  );
}

/**
 * Drops entries older than MAX_AGE_MS (by their Date header), then the
 * oldest entries beyond `max` (cache keys keep insertion order).
 */
async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const now = Date.now();
  const keys = await cache.keys();
  const fresh = [];
  for (const key of keys) {
    const response = await cache.match(key);
    const date = Date.parse(response?.headers.get("date") ?? "");
    if (!Number.isNaN(date) && now - date > MAX_AGE_MS) await cache.delete(key);
    else fresh.push(key);
  }
  await Promise.all(fresh.slice(0, Math.max(0, fresh.length - max)).map((key) => cache.delete(key)));
}

/** Same-origin /_next/static URLs a page's HTML loads (CSS, JS, fonts). */
function staticUrlsIn(html) {
  const urls = new Set();
  for (const match of html.matchAll(/["'(](\/_next\/static\/[^"')\s]+)/g)) urls.add(match[1]);
  return [...urls];
}

/**
 * The app shell: the home and offline pages plus every static file they
 * reference, so the offline page is styled even if it was never visited.
 */
async function precacheShell() {
  const pages = await caches.open(PAGE_CACHE);
  const assets = await caches.open(ASSET_CACHE);
  const statics = new Set();
  for (const path of SHELL_PAGES) {
    const response = await fetch(path, { cache: "no-cache" });
    if (!response.ok) throw new Error(`Precache failed for ${path}`);
    for (const url of staticUrlsIn(await response.clone().text())) statics.add(url);
    await pages.put(path, response);
  }
  await assets.addAll([...SHELL_FILES, ...statics]);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== PAGE_CACHE && key !== ASSET_CACHE).map((key) => caches.delete(key))),
      )
      .then(() => Promise.all([trim(PAGE_CACHE, MAX_PAGES), trim(ASSET_CACHE, MAX_ASSETS)]))
      .then(() => self.clients.claim()),
  );
});

/**
 * The page that registered the worker loaded before the worker could see its
 * requests. It sends its URL and resources here so that page works offline too.
 */
self.addEventListener("message", (event) => {
  if (event.data?.type !== "CACHE_CURRENT_PAGE") return;
  const { page, resources = [] } = event.data;
  event.waitUntil(
    (async () => {
      const assets = await caches.open(ASSET_CACHE);
      const wanted = resources
        .map((href) => new URL(href, self.location.origin))
        .filter((url) => url.origin === self.location.origin && isAsset(url));
      await Promise.all(wanted.map((url) => assets.add(url.href).catch(() => {})));
      const pageUrl = new URL(page, self.location.origin);
      if (pageUrl.origin === self.location.origin) {
        const response = await fetch(pageUrl.href, { cache: "no-cache" }).catch(() => null);
        if (response?.ok) await (await caches.open(PAGE_CACHE)).put(pageUrl.href, response);
      }
      await Promise.all([trim(PAGE_CACHE, MAX_PAGES), trim(ASSET_CACHE, MAX_ASSETS)]);
    })(),
  );
});

/**
 * Network first; offline, the cached copy, then (for pages only) /offline.
 *
 * "no-cache" makes the browser check with the server every time (a small 304
 * when nothing changed). Without it, the browser's own HTTP cache may answer:
 * `next start` sends prerendered pages with stale-while-revalidate, which
 * Chromium honours by showing the previous copy once after every update, so
 * new designs would appear only on the second visit.
 * Navigations keep redirect mode "manual", as the browser expects.
 */
async function networkFirst(event, { offlinePage }) {
  const { request } = event;
  try {
    const response = await fetch(request.url, {
      cache: "no-cache",
      credentials: "same-origin",
      redirect: request.mode === "navigate" ? "manual" : "follow",
    });
    // Only plain successful pages are stored: no redirects or errors.
    if (response.ok && response.type === "basic" && !response.redirected) {
      const copy = response.clone();
      event.waitUntil(
        caches
          .open(PAGE_CACHE)
          .then((cache) => cache.put(request, copy))
          .then(() => trim(PAGE_CACHE, MAX_PAGES)),
      );
    }
    return response;
  } catch {
    const cache = await caches.open(PAGE_CACHE);
    return (
      (await cache.match(request)) ||
      (await cache.match(request, { ignoreSearch: true })) ||
      (offlinePage && (await cache.match(OFFLINE_URL))) ||
      Response.error()
    );
  }
}

async function cacheFirstAsset(event) {
  const { request } = event;
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  // Hashed build files never change: no need to check the network again.
  if (cached && new URL(request.url).pathname.startsWith("/_next/static/")) return cached;
  const network = fetch(request)
    .then(async (response) => {
      if (response.ok) {
        await cache.put(request, response.clone());
        await trim(ASSET_CACHE, MAX_ASSETS);
      }
      return response;
    })
    .catch(() => cached || Response.error());
  if (cached) {
    event.waitUntil(network.catch(() => {}));
    return cached;
  }
  return network;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(event, { offlinePage: true }));
  } else if (url.pathname === SEARCH_INDEX) {
    event.respondWith(networkFirst(event, { offlinePage: false }));
  } else if (isAsset(url)) {
    event.respondWith(cacheFirstAsset(event));
  }
});
