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
 * Everything else, including Next.js client-navigation data (RSC requests),
 * goes straight to the network. If that fails offline, Next.js falls back to
 * a full page load, which this worker answers from the page cache.
 *
 * Both caches are capped so they can't grow without limit. Bump VERSION to
 * drop every cache after a breaking change.
 */
const VERSION = "v3";
const PAGE_CACHE = `pages-${VERSION}`;
const ASSET_CACHE = `assets-${VERSION}`;
const OFFLINE_URL = "/offline";
const SHELL_PAGES = ["/", OFFLINE_URL];
const SHELL_FILES = ["/manifest.webmanifest", "/icon.svg", "/icons/icon-192.png", "/icons/icon-512.png"];
const MAX_PAGES = 60;
const MAX_ASSETS = 300;

function isAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/artwork/") ||
    url.pathname.startsWith("/icons/")
  );
}

/** Drops the oldest entries (cache keys keep insertion order). */
async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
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
        const response = await fetch(pageUrl.href).catch(() => null);
        if (response?.ok) await (await caches.open(PAGE_CACHE)).put(pageUrl.href, response);
      }
      await Promise.all([trim(PAGE_CACHE, MAX_PAGES), trim(ASSET_CACHE, MAX_ASSETS)]);
    })(),
  );
});

async function networkFirstPage(event) {
  const { request } = event;
  try {
    const response = await fetch(request);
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
      (await cache.match(OFFLINE_URL)) ||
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
    event.respondWith(networkFirstPage(event));
  } else if (isAsset(url)) {
    event.respondWith(cacheFirstAsset(event));
  }
});
