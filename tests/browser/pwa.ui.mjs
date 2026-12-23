/**
 * PWA checks in production mode: manifest, installability, service worker,
 * caching and real offline behaviour. This script starts its own
 * `next start` on APP_PORT (default 3100) and later stops it, so "offline"
 * means the server is really gone, not a simulated network setting.
 *
 * 1. npm run build
 * 2. Start Chrome or Edge with a debugging port, e.g.
 *      chrome --headless=new --remote-debugging-port=9222 about:blank
 * 3. npm run test:pwa                 (CDP_URL=… for another debugging port)
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PORT = Number(process.env.APP_PORT ?? 3100);
const BASE = `http://localhost:${PORT}`;
const CDP = process.env.CDP_URL ?? "http://localhost:9222";
// Cache names follow the VERSION constant in public/sw.js.
const SW_VERSION = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8").match(/const VERSION = "([^"]+)"/)[1];
const PAGES = `pages-${SW_VERSION}`;
const ASSETS = `assets-${SW_VERSION}`;
const designs = JSON.parse(readFileSync(new URL("../../data/designs.json", import.meta.url), "utf8"));
const [first, second, unvisited] = [designs[0], designs[1], designs.at(-1)];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- production server we control ---
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  cwd: ROOT,
  stdio: "ignore",
});
const stopServer = () => {
  if (server.exitCode === null) server.kill();
};
process.on("exit", stopServer);
for (let i = 0; i < 60; i++) {
  if (await fetch(`${BASE}/robots.txt`).then((r) => r.ok, () => false)) break;
  await sleep(500);
}

// --- browser ---
const target = await (await fetch(`${CDP}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    const t = setTimeout(() => {
      pending.delete(i);
      rej(new Error(`CDP timeout: ${method}`));
    }, 20000);
    pending.set(i, (m) => {
      clearTimeout(t);
      m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result);
    });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? expr);
  return r.result.value;
};
const waitFor = async (expr, label, timeout = 10000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await evaluate(expr).catch(() => false)) return;
    await sleep(100);
  }
  throw new Error(`Timed out: ${label}`);
};
const open = async (path) => {
  await send("Page.navigate", { url: BASE + path });
  await waitFor(`document.readyState === "complete" && !!document.querySelector('h1')`, path);
  await sleep(300);
};

let passed = 0;
const failures = [];
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`✔ ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`✖ ${name}\n    ${e.message}`);
  }
}
const eq = (a, b, msg) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
};
const styled = `getComputedStyle(document.body).backgroundColor === "rgb(247, 242, 232)"`;

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
// Start like a first-time visitor: no service worker, caches or storage.
await send("Storage.clearDataForOrigin", { origin: BASE, storageTypes: "all" });

// First visit lands on a design page (as from search), not the home page.
await open(`/kolam/${first.slug}`);

await check("manifest: name, short name, colours, standalone, icons", async () => {
  const { url, errors, data } = await send("Page.getAppManifest");
  eq(errors, [], "manifest errors");
  if (!url.endsWith("/manifest.webmanifest")) throw new Error(`manifest url ${url}`);
  const m = JSON.parse(data);
  eq([m.name, m.short_name, m.display, m.start_url], ["Rangoli Atlas", "Rangoli Atlas", "standalone", "/"], "fields");
  eq([m.theme_color, m.background_color], ["#f7f2e8", "#f7f2e8"], "colours");
  eq(m.icons.map((i) => `${i.sizes} ${i.purpose}`), ["192x192 any", "512x512 any", "512x512 maskable"], "icons");
  for (const icon of m.icons) {
    const r = await fetch(BASE + icon.src);
    if (!r.ok || r.headers.get("content-type") !== "image/png") throw new Error(`icon ${icon.src}`);
  }
});

await check("installable (browser reports no installability errors)", async () => {
  await waitFor(`navigator.serviceWorker.ready.then(() => true)`, "service worker ready", 15000);
  const { installabilityErrors } = await send("Page.getInstallabilityErrors");
  eq(installabilityErrors.map((e) => e.errorId), [], "installability errors");
});

await check("service worker: registered for the whole site, served uncached", async () => {
  eq(await evaluate(`navigator.serviceWorker.getRegistration().then(r => [r.scope, !!r.active])`), [`${BASE}/`, true], "registration");
  const r = await fetch(`${BASE}/sw.js`);
  eq(r.headers.get("cache-control"), "no-cache, no-store, must-revalidate", "sw cache-control");
});

await check("app shell and the first page are cached after the first visit", async () => {
  await waitFor(
    `caches.open('${PAGES}').then(c => c.keys()).then(k => k.map(r => new URL(r.url).pathname)).then(p => ["/", "/offline", "/kolam/${first.slug}"].every(x => p.includes(x)))`,
    "pages cached",
    15000,
  );
  const assets = await evaluate(`caches.open('${ASSETS}').then(c => c.keys()).then(k => k.map(r => { const u = new URL(r.url); return u.pathname === '/_next/image' ? u.searchParams.get('url') : u.pathname; }))`);
  if (!assets.some((p) => p.endsWith(".css"))) throw new Error("no CSS cached");
  if (!assets.some((p) => p.endsWith(".woff2"))) throw new Error("no fonts cached");
  // Raster artwork is served through the image optimiser (/_next/image?url=…).
  if (!assets.includes(first.artwork.src)) throw new Error("first page's artwork not cached");
});

await check("online, pages come from the network, never a stale cached copy", async () => {
  await open("/designs");
  eq(await evaluate(`!!navigator.serviceWorker.controller`), true, "controlled");
  // Plant an outdated copy of a page, as if the design had since been edited.
  await evaluate(
    `caches.open('${PAGES}').then(c => c.put('/kolam/${second.slug}', new Response('<h1>STALE COPY</h1>', { headers: { 'content-type': 'text/html' } }))).then(() => true)`,
  );
  await open(`/kolam/${second.slug}`);
  eq(await evaluate(`document.querySelector('h1').textContent`), second.title, "fresh page shown");
  // …and the fresh copy replaced the stale one for offline use.
  await waitFor(
    `caches.open('${PAGES}').then(c => c.match('/kolam/${second.slug}')).then(r => r.text()).then(t => !t.includes('STALE COPY'))`,
    "cache refreshed",
  );
});

await check("offline copies older than 30 days are dropped", async () => {
  const old = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toUTCString();
  const recent = new Date().toUTCString();
  await evaluate(
    `caches.open('${PAGES}').then(c => Promise.all([
      c.put('/__expired-test', new Response('old', { headers: { 'content-type': 'text/html', date: '${old}' } })),
      c.put('/__recent-test', new Response('new', { headers: { 'content-type': 'text/html', date: '${recent}' } })),
    ])).then(() => true)`,
  );
  await open("/about"); // caching a page prunes the page cache
  await waitFor(`caches.open('${PAGES}').then(c => c.match('/__expired-test')).then(r => !r)`, "expired copy removed");
  eq(await evaluate(`caches.open('${PAGES}').then(c => c.match('/__recent-test')).then(r => !!r)`), true, "recent copy kept");
  await evaluate(`caches.open('${PAGES}').then(c => c.delete('/__recent-test'))`);
});

await check("the design index is cached for offline use once Explore has loaded it", async () => {
  await waitFor(`caches.open('${PAGES}').then(c => c.match('/search-index.json')).then(r => !!r)`, "index cached");
  // Save a design and visit Saved designs online, so the page is cached too.
  await evaluate(`localStorage.setItem('rangoli-atlas:favourites:v1', JSON.stringify(['${second.slug}'])); true`);
  await open("/favourites");
  await waitFor(`document.querySelector('main a[href="/kolam/${second.slug}"]') !== null`, "saved design shown online");
});

stopServer();
await sleep(1000);

await check("offline: a visited design page opens, styled, with its artwork", async () => {
  eq(await fetch(`${BASE}/`).then(() => "up", () => "down"), "down", "server is stopped");
  await open(`/kolam/${second.slug}`);
  eq(await evaluate(`document.querySelector('h1').textContent`), second.title, "title");
  eq(await evaluate(styled), true, "styled");
  await waitFor(`[...document.images].some(i => (i.src.endsWith("${second.artwork.src}") || decodeURIComponent(i.currentSrc || i.src).includes("url=${second.artwork.src}")) && i.complete && i.naturalWidth > 0)`, "artwork");
});

await check("offline: the very first page (loaded before the worker took over) opens", async () => {
  await open(`/kolam/${first.slug}`);
  eq(await evaluate(`document.querySelector('h1').textContent`), first.title, "title");
  eq(await evaluate(styled), true, "styled");
});

await check("offline: Explore search still works on the cached page", async () => {
  await open("/designs?q=diamond");
  const expected = designs.filter((d) => /diamond/i.test(`${d.title} ${d.slug} ${d.description} ${(d.tags ?? []).join(" ")}`)).length;
  await waitFor(`/designs found/.test(document.querySelector('p[role=status]')?.textContent ?? "")`, "search ran", 10000);
  eq(await evaluate(`document.querySelector('input[type=search]').value`), "diamond", "query");
  const shown = await evaluate(`parseInt(document.querySelector('p[role=status]').textContent, 10)`);
  if (!(shown > 0 && shown <= expected + 2)) throw new Error(`count ${shown}, roughly ${expected} expected`);
});

await check("offline: Saved designs still lists saved designs", async () => {
  await open("/favourites");
  await waitFor(`document.querySelector('main a[href="/kolam/${second.slug}"]') !== null`, "saved design shown offline");
});

await check("offline: an unvisited page shows the styled offline page", async () => {
  await open(`/kolam/${unvisited.slug}`);
  eq(await evaluate(`document.querySelector('h1').textContent`), "You are offline", "offline page");
  eq(await evaluate(styled), true, "styled");
  eq(await evaluate(`/already visited/.test(document.querySelector('main').textContent)`), true, "explains");
});

await send("Storage.clearDataForOrigin", { origin: BASE, storageTypes: "all" });
console.log(`\n${passed} passed, ${failures.length} failed`);
ws.close();
stopServer();
process.exit(failures.length ? 1 : 0);
