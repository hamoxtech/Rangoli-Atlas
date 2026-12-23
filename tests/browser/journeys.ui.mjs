/**
 * End-to-end journeys not covered by explore.ui.mjs: navigation (desktop
 * and phone menu), sharing (share sheet and copy-link fallback), Saved
 * designs, downloads, style/collection/occasion routes, and Explore when the
 * design index can't load.
 *
 * With SCALE_URL set (a build from tests/scale/build-at-scale.mjs --keep,
 * served with next start), also checks paginated listings and a freehand
 * design with no dot grid.
 *
 *   APP_URL=http://localhost:3000 CDP_URL=http://localhost:9222 [SCALE_URL=…] node tests/browser/journeys.ui.mjs
 */
import { readFileSync } from "node:fs";

const BASE = process.env.APP_URL ?? "http://localhost:3000";
const CDP = process.env.CDP_URL ?? "http://localhost:9222";
const SCALE = process.env.SCALE_URL ?? null;
const designs = JSON.parse(readFileSync(new URL("../../data/designs.json", import.meta.url), "utf8"));
const bySlug = (slug) => designs.find((d) => d.slug === slug);
const sikku = designs.filter((d) => d.category === "sikku-kolam");

const target = await (await fetch(`${CDP}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message.result ?? { error: message.error });
    pending.delete(message.id);
  }
});
const send = (method, params = {}) => new Promise((resolve) => { const i = ++id; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? expression);
  return result.result.value;
};
const waitFor = async (expression, label, timeout = 8000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await evaluate(expression).catch(() => false)) return;
    await sleep(50);
  }
  throw new Error(`Timed out: ${label}`);
};
const open = async (url) => {
  await send("Page.navigate", { url });
  await sleep(300);
  await waitFor(`document.readyState === "complete"`, url, 15000);
  await sleep(300);
};
/** Real mouse click at the element's centre, once its position is stable. */
const click = async (selector) => {
  const box = await evaluate(`(async () => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error("no element " + ${JSON.stringify(selector)});
    el.scrollIntoView({ block: "center" });
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    let last = null;
    for (let i = 0; i < 20; i++) {
      await frame();
      const r = el.getBoundingClientRect();
      const now = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      if (last && now.x === last.x && now.y === last.y) return now;
      last = now;
    }
    return last;
  })()`);
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 });
  await sleep(150);
};
const setWidth = (width) => send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
// Next.js keeps recently visited pages mounted but hidden (for back/forward),
// so count only links that are actually displayed.
const VISIBLE_LINKS = `window.visibleLinks = () => [...document.querySelectorAll('main ul a[href^="/kolam/"]')].filter((a) => a.offsetParent !== null)`;
const h1 = () => evaluate(`document.querySelector('h1')?.textContent.trim()`);
const path = () => evaluate(`location.pathname + location.search`);

let passed = 0;
const failures = [];
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`✔ ${name}`);
  } catch (error) {
    failures.push(name);
    console.log(`✖ ${name}\n    ${error.message.split("\n")[0]}`);
  }
}
const eq = (actual, expected, label) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
};

await send("Page.enable");
await send("Network.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: VISIBLE_LINKS });
await send("Storage.clearDataForOrigin", { origin: BASE, storageTypes: "all" });

await check("desktop header: Explore, Categories and About lead to their pages", async () => {
  await setWidth(1280);
  for (const [label, expectedPath] of [["Explore", "/designs"], ["Categories", "/categories"], ["About", "/about"]]) {
    await open(BASE + "/");
    await evaluate(`[...document.querySelectorAll('header nav a')].find(a => a.textContent.trim() === ${JSON.stringify(label)}).setAttribute('data-n', '1'); true`);
    await click('[data-n="1"]');
    await waitFor(`location.pathname === ${JSON.stringify(expectedPath)}`, label);
    eq(await evaluate(`document.querySelector('header nav a[aria-current="page"]')?.textContent.trim()`), label, `${label} marked current`);
  }
});

await check("phone menu: opens, navigates, and closes after choosing a page", async () => {
  await setWidth(390);
  await open(BASE + "/");
  await click("header button[aria-expanded]");
  eq(await evaluate(`document.querySelector('header button[aria-expanded]').getAttribute('aria-expanded')`), "true", "menu open");
  await evaluate(`[...document.querySelectorAll('header a')].filter(a => a.offsetParent).find(a => a.textContent.trim() === 'Categories').setAttribute('data-m', '1'); true`);
  await click('[data-m="1"]');
  await waitFor(`location.pathname === '/categories'`, "navigated");
  await sleep(200);
  eq(await evaluate(`document.querySelector('header button[aria-expanded]').getAttribute('aria-expanded')`), "false", "menu closed");
});

await check("header search icon opens Explore with the search box focused", async () => {
  await setWidth(1280);
  await open(BASE + "/about");
  await click('header a[href="/designs#search"]');
  await waitFor(`location.pathname === '/designs' && document.activeElement?.type === 'search'`, "search focused");
});

await check("style, collection and occasion pages link to all their designs", async () => {
  await setWidth(1280);
  await open(BASE + "/categories");
  await click('main a[href="/categories/sikku-kolam"]');
  // The URL changes before the new page renders: wait for its heading.
  await waitFor(`location.pathname === '/categories/sikku-kolam' && document.querySelector('h1')?.textContent === 'Sikku Kolam'`, "style page");
  const linked = await evaluate(`[...new Set(visibleLinks().map(a => a.getAttribute('href').split('/').pop()))].sort()`);
  eq(linked, sikku.map((d) => d.slug).sort(), "every Sikku Kolam design linked");
  eq(await evaluate(`!!document.querySelector('nav[aria-label$="pages"]')`), false, "no pagination for one page");
  await click('main a[href="/collections/beginner"]');
  await waitFor(`location.pathname === '/collections/beginner' && /beginners/.test(document.querySelector('h1')?.textContent)`, "collection page");
  eq(await evaluate(`visibleLinks().length`), designs.filter((d) => d.difficulty === "beginner").length, "beginner designs");
  await open(BASE + "/occasions/pongal");
  eq(await evaluate(`visibleLinks().length`), designs.filter((d) => d.occasions.includes("pongal")).length, "Pongal designs");
});

const [a, b] = designs;
await check("share: uses the device share sheet with the design's link", async () => {
  await open(`${BASE}/kolam/${a.slug}`);
  await evaluate(`window.__shared = null; navigator.share = async (data) => { window.__shared = data; }; true`);
  await evaluate(`[...document.querySelectorAll('main button')].find(b => b.textContent.trim() === 'Share').setAttribute('data-s', '1'); true`);
  await click('[data-s="1"]');
  await waitFor(`window.__shared !== null`, "share called");
  eq(await evaluate(`window.__shared`), { title: a.title, url: `${BASE}/kolam/${a.slug}` }, "shared data");
});

await check("share: without a share sheet, copies the link and says so", async () => {
  await open(`${BASE}/kolam/${a.slug}`);
  await evaluate(`delete Navigator.prototype.share; window.__copied = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true }); true`);
  await evaluate(`[...document.querySelectorAll('main button')].find(b => b.textContent.trim() === 'Share').setAttribute('data-s', '1'); true`);
  await click('[data-s="1"]');
  await waitFor(`window.__copied !== null`, "copied");
  eq(await evaluate(`window.__copied`), `${BASE}/kolam/${a.slug}`, "copied link");
  await waitFor(`[...document.querySelectorAll('[role=status]')].some(s => s.textContent.includes('Link copied'))`, "announced");
});

await check("download: names the file after the design and serves the artwork", async () => {
  await open(`${BASE}/kolam/${a.slug}`);
  const link = await evaluate(`(() => { const l = [...document.querySelectorAll('main a[download]')].find(l => l.textContent.includes('Download')); return { href: l.getAttribute('href'), file: l.getAttribute('download'), label: l.textContent.trim() }; })()`);
  eq(link, { href: a.artwork.src, file: `${a.slug}.svg`, label: "Download SVG" }, "download link");
  const response = await fetch(BASE + link.href);
  eq([response.status, response.headers.get("content-type")?.split(";")[0]], [200, "image/svg+xml"], "file served");
});

await check("Saved designs: lists what was saved, updates when removed, then shows the empty state", async () => {
  await send("Storage.clearDataForOrigin", { origin: BASE, storageTypes: "local_storage" });
  for (const design of [a, b]) {
    await open(`${BASE}/kolam/${design.slug}`);
    await click('main button[aria-pressed="false"]');
    await waitFor(`!!document.querySelector('main button[aria-pressed="true"]')`, `saved ${design.slug}`);
  }
  await open(`${BASE}/favourites`);
  await waitFor(`visibleLinks().length === 2`, "two saved");
  eq(await evaluate(`visibleLinks().map(a => a.getAttribute('href'))`), [`/kolam/${a.slug}`, `/kolam/${b.slug}`], "saved order");
  await click(`main ul li:first-child button[aria-pressed="true"]`);
  await waitFor(`visibleLinks().length === 1`, "one left after removing");
  await click(`main ul li:first-child button[aria-pressed="true"]`);
  await waitFor(`[...document.querySelectorAll('main h2')].some(h => h.textContent.includes('Nothing saved yet'))`, "empty state");
});

await check("Saved designs ignores designs that no longer exist", async () => {
  await evaluate(`localStorage.setItem('rangoli-atlas:favourites:v1', JSON.stringify(['removed-design', '${a.slug}'])); true`);
  await open(`${BASE}/favourites`);
  await waitFor(`visibleLinks().length === 1`, "only the existing design");
  await evaluate(`localStorage.clear(); true`);
});

await check("Explore without the design index: a clear message with Try again", async () => {
  await send("Network.setBlockedURLs", { urls: ["*/search-index.json"] });
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await open(`${BASE}/designs`);
  await waitFor(`[...document.querySelectorAll('main h2')].some(h => h.textContent.includes('couldn’t be loaded'))`, "message shown");
  eq(await evaluate(`[...document.querySelectorAll('main button')].some(b => b.textContent.trim() === 'Try again')`), true, "Try again offered");
  await send("Network.setBlockedURLs", { urls: [] });
  await evaluate(`[...document.querySelectorAll('main button')].find(b => b.textContent.trim() === 'Try again').setAttribute('data-r', '1'); true`);
  await click('[data-r="1"]');
  await waitFor(`!!document.querySelector('p[role=status][aria-live]')?.textContent`, "gallery loads after retry", 15000);
  await send("Network.setCacheDisabled", { cacheDisabled: false });
});

if (SCALE) {
  await check(`[scale] long style listings are paginated with crawlable links`, async () => {
    await setWidth(1280);
    await open(`${SCALE}/categories/sikku-kolam`);
    const first = await evaluate(`visibleLinks().map(a => a.getAttribute('href'))`);
    eq(first.length, 48, "48 designs on page 1");
    const nav = await evaluate(`(() => { const n = document.querySelector('nav[aria-label="Sikku Kolam pages"]'); return { current: n.querySelector('[aria-current=page]').textContent, next: n.querySelector('a[rel=next]').getAttribute('href'), prev: !!n.querySelector('a[rel=prev]') }; })()`);
    eq(nav, { current: "Page 1", next: "/categories/sikku-kolam/page/2", prev: false }, "pagination on page 1");
    await click('nav[aria-label="Sikku Kolam pages"] a[rel=next]');
    await waitFor(`location.pathname === '/categories/sikku-kolam/page/2' && /page 2 of/.test(document.querySelector('main h2')?.textContent)`, "page 2");
    const second = await evaluate(`visibleLinks().map(a => a.getAttribute('href'))`);
    eq(second.some((href) => first.includes(href)), false, "page 2 shows different designs");
    const head = await evaluate(`({ title: document.title, canonical: document.querySelector('link[rel=canonical]').href, h2: [...document.querySelectorAll('main h2')][0].textContent })`);
    if (!/\(page 2 of \d+\)/.test(head.title) || !head.canonical.endsWith("/categories/sikku-kolam/page/2") || !/page 2 of/.test(head.h2)) throw new Error(JSON.stringify(head));
  });

  await check(`[scale] a freehand colour design has no invented grid, loops or guide`, async () => {
    await open(`${SCALE}/kolam/synthetic-vine-3`);
    const facts = await evaluate(`Object.fromEntries([...document.querySelectorAll('main dl dt')].map(dt => [dt.textContent.trim(), dt.nextElementSibling.textContent.trim()]))`);
    eq(facts.Dots, "Freehand, no dot grid", "dots fact");
    eq(["Grid", "Line", "Drawing time"].filter((k) => k in facts), [], "no grid, line or time facts");
    eq(await evaluate(`/step|dot grid/i.test([...document.querySelectorAll('main h2')].map(h => h.textContent).join(' '))`), false, "no guide sections");
  });

  await check(`[scale] Explore filters and searches 500 designs`, async () => {
    await open(`${SCALE}/designs?category=freehand&palette=colour&q=vine`);
    await waitFor(`/found/.test(document.querySelector('p[role=status][aria-live]')?.textContent ?? '')`, "results");
    const count = parseInt(await evaluate(`document.querySelector('p[role=status][aria-live]').textContent`), 10);
    if (!(count > 0)) throw new Error(`no results: ${count}`);
    const cards = await evaluate(`[...document.querySelectorAll('main ul article p')].filter(p => p.textContent.includes('Freehand Rangoli')).length`);
    if (cards === 0) throw new Error("cards are not freehand rangoli");
  });
}

console.log(`\n${passed} passed, ${failures.length} failed`);
await fetch(`${CDP}/json/close/${target.id}`).catch(() => {});
process.exit(failures.length ? 1 : 0);
