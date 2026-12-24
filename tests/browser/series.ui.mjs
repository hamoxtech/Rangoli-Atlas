/**
 * Day-by-day series (30 Days of Margazhi): landing page, day order,
 * previous/next on design pages, the completion tracker (localStorage),
 * the homepage feature, and layout at phone to desktop widths.
 *
 *   APP_URL=http://localhost:3000 CDP_URL=http://localhost:9222 node tests/browser/series.ui.mjs
 */
import { readFileSync } from "node:fs";

const BASE = process.env.APP_URL ?? "http://localhost:3000";
const CDP = process.env.CDP_URL ?? "http://localhost:9222";
const collections = JSON.parse(readFileSync(new URL("../../data/collections.json", import.meta.url), "utf8"));
const designs = JSON.parse(readFileSync(new URL("../../data/designs.json", import.meta.url), "utf8"));
const SERIES = collections.find((item) => item.slug === "30-days-of-margazhi-kolam");
const DAYS = SERIES.designs;
const title = (slug) => designs.find((d) => d.slug === slug).title;
const URL_ = `${BASE}/collections/${SERIES.slug}`;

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


const cardTitles = () => evaluate(`[...document.querySelectorAll('#days article h3 a')].filter(a => a.offsetParent).map(a => a.getAttribute('href').split('/').pop())`);
const progressText = () => evaluate(`document.querySelector('[aria-labelledby=progress-heading] p.font-display')?.textContent.replace(/\\s+/g, ' ').trim()`);

await check("landing page shows all 30 days in order, each linking to its design", async () => {
  await setWidth(1280);
  await open(URL_);
  eq(await h1(), SERIES.name, "heading");
  eq(await cardTitles(), DAYS, "cards in day order");
  const labels = await evaluate(`[...document.querySelectorAll('#days article span.font-display')].map(s => s.textContent.trim())`);
  eq(labels[0], "Day 01", "first label");
  eq(labels[29], "Day 30", "last label");
  eq(await evaluate(`document.querySelectorAll('#days article img').length`), 30, "30 images");
  eq(await evaluate(`[...document.querySelectorAll('#days article img')].filter(i => i.complete && i.naturalWidth === 0).length`), 0, "no broken images");
  eq(await evaluate(`[...document.querySelectorAll('#days article')].every(a => /Step-by-step guide/.test(a.textContent))`), true, "guide label on every card");
  eq(await evaluate(`document.body.textContent.includes('Coming soon')`), false, "nothing shown as coming soon");
});

await check("Explore the Collection jumps to the days", async () => {
  await open(URL_);
  await click('a[href="#days"]');
  await waitFor(`location.hash === '#days'`, "hash");
});

await check("design pages show their day and step through the series in order", async () => {
  await open(`${BASE}/kolam/${DAYS[0]}`);
  eq(await evaluate(`[...document.querySelectorAll('header a')].some(a => a.textContent.includes('Day 01 · 30 Days of Margazhi'))`), true, "day 1 badge");
  eq(await evaluate(`!!document.querySelector('a[rel=prev]')`), false, "no previous on day 1");
  for (let day = 1; day < 4; day++) {
    await click('a[rel=next]');
    await waitFor(`location.pathname === '/kolam/${DAYS[day]}' && document.querySelector('h1')?.textContent === ${JSON.stringify(title(DAYS[day]))}`, `day ${day + 1}`);
  }
  await click('a[rel=prev]');
  await waitFor(`location.pathname === '/kolam/${DAYS[2]}'`, "back to day 3");
});

await check("day 30 leads back to the collection, not to an unrelated design", async () => {
  await open(`${BASE}/kolam/${DAYS[29]}`);
  eq(await evaluate(`!!document.querySelector('a[rel=next]')`), false, "no next on day 30");
  eq(await evaluate(`document.querySelector('a[rel=prev]').getAttribute('href')`), `/kolam/${DAYS[28]}`, "previous is day 29");
  eq(await evaluate(`[...document.querySelectorAll('nav a')].some(a => a.getAttribute('href') === '/collections/${SERIES.slug}' && /Back to all 30/.test(a.textContent))`), true, "back link");
});

await check("designs outside the series have no series panel", async () => {
  const outside = designs.find((d) => !DAYS.includes(d.slug)).slug;
  await open(`${BASE}/kolam/${outside}`);
  eq(await evaluate(`document.body.textContent.includes('30 Days of Margazhi') && !!document.querySelector('a[rel=next]')`), false, "no panel");
});

await check("tracker: mark, count, persist after reload, unmark from the design page, reset", async () => {
  await send("Storage.clearDataForOrigin", { origin: BASE, storageTypes: "local_storage" });
  await open(URL_);
  await waitFor(`!document.querySelector('#days article button[data-track$="complete_day"]').disabled`, "ready");
  eq(await progressText(), "0 / 30 designs completed", "starts at 0");
  for (const n of [1, 2, 3]) {
    await click(`#days li:nth-child(${n}) article button[data-track$="complete_day"]`);
  }
  eq(await progressText(), "3 / 30 designs completed", "3 marked");
  eq(await path(), `/collections/${SERIES.slug}`, "toggles did not navigate");
  await open(URL_);
  await waitFor(`/^3 \\//.test(document.querySelector('[aria-labelledby=progress-heading] p.font-display')?.textContent.trim() ?? '')`, "persisted");
  await open(`${BASE}/kolam/${DAYS[0]}`);
  await waitFor(`!!document.querySelector('main button[aria-pressed][data-track$="complete_day"]:not([disabled])')`, "design toggle ready");
  eq(await evaluate(`document.querySelector('main button[data-track$="complete_day"]').getAttribute('aria-pressed')`), "true", "day 1 shows completed");
  await click('main button[data-track$="complete_day"]');
  await open(URL_);
  await waitFor(`/^2 \\//.test(document.querySelector('[aria-labelledby=progress-heading] p.font-display')?.textContent.trim() ?? '')`, "2 after unmarking");
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Reset progress').setAttribute('data-r', '1'); true`);
  await click('[data-r="1"]');
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Yes, reset').setAttribute('data-y', '1'); true`);
  await click('[data-y="1"]');
  eq(await progressText(), "0 / 30 designs completed", "reset");
});

await check("visiting a design never marks it completed", async () => {
  await send("Storage.clearDataForOrigin", { origin: BASE, storageTypes: "local_storage" });
  for (const slug of DAYS.slice(0, 3)) await open(`${BASE}/kolam/${slug}`);
  await open(URL_);
  await waitFor(`!document.querySelector('#days article button[data-track$="complete_day"]').disabled`, "ready");
  eq(await progressText(), "0 / 30 designs completed", "still 0");
});

await check("homepage feature links to the collection", async () => {
  await open(BASE + "/");
  eq(await evaluate(`document.querySelector('#seasonal-heading')?.textContent`), "Celebrate Margazhi, one Kolam at a time.", "heading");
  await evaluate(`[...document.querySelectorAll('section[aria-labelledby=seasonal-heading] a')].find(a => a.textContent.includes('Explore 30 Days of Margazhi')).setAttribute('data-s', '1'); true`);
  await click('[data-s="1"]');
  await waitFor(`location.pathname === '/collections/${SERIES.slug}'`, "landing");
});

for (const width of [360, 390, 768, 1024, 1440]) {
  await check(`no sideways scroll at ${width}px (landing, a design page, home)`, async () => {
    await setWidth(width);
    for (const url of [URL_, `${BASE}/kolam/${DAYS[9]}`, BASE + "/"]) {
      await open(url);
      const over = await evaluate(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
      if (over > 0) throw new Error(`${url} overflows by ${over}px`);
    }
  });
}

await check("unknown series page numbers are 404s", async () => {
  const status = (await fetch(`${URL_}/page/2`)).status;
  eq(status, 404, "/page/2");
});

console.log(`\n${passed} passed, ${failures.length} failed`);
await fetch(`${CDP}/json/close/${target.id}`).catch(() => {});
process.exit(failures.length ? 1 : 0);
