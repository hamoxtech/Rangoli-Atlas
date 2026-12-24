/**
 * Search suggestions (homepage and Explore): what shows before typing, while
 * typing, and when nothing matches ("No matches found"); mouse and keyboard
 * choice; Escape; submitting; and that Explore still filters live.
 *
 *   APP_URL=http://localhost:3000 CDP_URL=http://localhost:9222 node tests/browser/search.ui.mjs
 */
import { readFileSync } from "node:fs";

const BASE = process.env.APP_URL ?? "http://localhost:3000";
const CDP = process.env.CDP_URL ?? "http://localhost:9222";
const explore = JSON.parse(readFileSync(new URL("../../data/explore.json", import.meta.url), "utf8"));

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

const KEYS = { ArrowDown: 40, ArrowUp: 38, Enter: 13, Escape: 27, Tab: 9 };
const press = async (key) => {
  for (const type of ["keyDown", "keyUp"]) {
    await send("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: KEYS[key], nativeVirtualKeyCode: KEYS[key] });
  }
  await sleep(120);
};
const type = async (text) => {
  for (const char of text) {
    await send("Input.insertText", { text: char });
    await sleep(40);
  }
  await sleep(250);
};
const listOf = (input) => `document.getElementById(document.querySelector(${JSON.stringify(input)}).getAttribute('aria-controls'))`;
const listOpen = (input) => evaluate(`document.querySelector(${JSON.stringify(input)}).getAttribute('aria-expanded') === 'true'`);
const options = (input) => evaluate(`[...${listOf(input)}.querySelectorAll('[role=option]')].map(o => o.querySelector('span span').textContent.trim())`);
const groups = (input) => evaluate(`[...${listOf(input)}.querySelectorAll('[role=group]')].map(g => g.getAttribute('aria-label'))`);
const listText = (input) => evaluate(`${listOf(input)}.textContent`);
const HERO = "#hero-search";
const EXPLORE = "#search input[type=search]";

await check("homepage: focusing the empty box shows where to start", async () => {
  await setWidth(1280);
  await open(BASE + "/");
  await click(HERO);
  await waitFor(`document.querySelector('${HERO}').getAttribute('aria-expanded') === 'true'`, "list open");
  eq((await groups(HERO))[0], "Start with", "group");
  eq((await options(HERO)).length, explore.startWith.length, "one option per start-with pick");
});

await check("homepage: typing suggests matching styles, collections and designs", async () => {
  await type("peac");
  const shown = await options(HERO);
  if (!shown.includes("Peacock rangoli")) throw new Error(`no Peacock rangoli in ${shown}`);
  if (!shown.some((label) => /peacock/i.test(label) && label !== "Peacock rangoli")) throw new Error("no peacock designs");
  if (!shown.at(-1).startsWith("See all")) throw new Error("no see-all option");
  // The image optimiser makes each size once, so a cold server can take a moment.
  await waitFor(`[...document.querySelectorAll('[role=option] img')].filter(i => i.offsetParent).every(i => i.complete && i.naturalWidth > 0)`, "thumbnails load", 15000);
});

await check("homepage: arrow keys and Enter open the highlighted suggestion", async () => {
  await press("ArrowDown");
  const first = await evaluate(`document.getElementById(document.querySelector('${HERO}').getAttribute('aria-activedescendant')).textContent`);
  if (!first.includes("Peacock rangoli")) throw new Error(`first option was ${first}`);
  await press("Enter");
  await waitFor(`location.pathname === '/collections/peacock'`, "peacock collection");
});

await check("homepage: Enter without choosing searches Explore for the text", async () => {
  await open(BASE + "/");
  await click(HERO);
  await type("lotus");
  await press("Enter");
  await waitFor(`location.pathname === '/designs' && new URLSearchParams(location.search).get('q') === 'lotus'`, "explore with q");
});

await check("no match: says 'No matches found' and offers starting points", async () => {
  await open(BASE + "/");
  await click(HERO);
  await type("zzqx");
  eq(await listOpen(HERO), true, "still open");
  const text = await listText(HERO);
  if (!text.includes("No matches found for “zzqx”")) throw new Error(`message missing: ${text.slice(0, 120)}`);
  eq((await options(HERO)).length, explore.startWith.length, "starting points offered");
  eq(await groups(HERO), ["Try one of these instead"], "fallback group");
});

await check("Escape closes the list, a second Escape clears the box", async () => {
  await press("Escape");
  eq(await listOpen(HERO), false, "closed");
  eq(await evaluate(`document.querySelector('${HERO}').value`), "zzqx", "text kept");
  await press("Escape");
  eq(await evaluate(`document.querySelector('${HERO}').value`), "", "cleared");
});

await check("Explore: suggestions appear while results still filter live", async () => {
  await open(BASE + "/designs");
  await waitFor(`/^\\d+ designs$/.test(document.querySelector('p[role=status][aria-live]')?.textContent.trim() ?? '')`, "index ready");
  await click(EXPLORE);
  await type("lotus");
  await waitFor(`/found/.test(document.querySelector('p[role=status][aria-live]').textContent)`, "results filtered");
  eq(await listOpen(EXPLORE), true, "suggestions open");
  const shown = await options(EXPLORE);
  if (!shown.some((label) => /lotus/i.test(label))) throw new Error(`no lotus suggestions: ${shown}`);
  await press("Enter");
  eq(await listOpen(EXPLORE), false, "Enter closes the list");
  await waitFor(`location.search === '?q=lotus'`, "query kept in URL");
});

await check("Explore: no match shows the message in the list and the empty results", async () => {
  await click(EXPLORE);
  await evaluate(`document.querySelector('${EXPLORE}').select(); true`);
  await type("zzqx");
  const text = await listText(EXPLORE);
  if (!text.includes("No matches found for “zzqx”")) throw new Error("no message in list");
  await waitFor(`/0 designs found|No designs/i.test(document.querySelector('main').textContent)`, "empty results");
});

await check("Explore: clicking a design suggestion opens it", async () => {
  await press("Escape");
  await press("Escape");
  await type("lotus");
  await evaluate(`[...document.querySelectorAll('[role=option]')].find(o => o.querySelector('img') && o.offsetParent).setAttribute('data-pick', '1'); true`);
  const label = await evaluate(`document.querySelector('[data-pick]').querySelector('span span').textContent`);
  await click('[data-pick="1"]');
  await waitFor(`location.pathname.startsWith('/kolam/') && document.querySelector('h1')?.textContent === ${JSON.stringify("__LABEL__")}`.replace("__LABEL__", label.replace(/"/g, '\\"')), "design page");
});

await check("phone: the list fits the screen and options are easy to tap", async () => {
  await setWidth(360);
  await open(BASE + "/");
  await click(HERO);
  await type("kolam");
  const box = await evaluate(`(() => { const l = ${listOf(HERO)}.getBoundingClientRect(); return { left: l.left, right: l.right, w: innerWidth }; })()`);
  if (box.left < 0 || box.right > box.w) throw new Error(`list off screen: ${JSON.stringify(box)}`);
  const heights = await evaluate(`[...document.querySelectorAll('[role=option]')].filter(o => o.offsetParent).map(o => o.getBoundingClientRect().height)`);
  if (heights.some((h) => h < 44)) throw new Error(`small options: ${heights}`);
  eq(await evaluate(`document.documentElement.scrollWidth - document.documentElement.clientWidth`), 0, "no sideways scroll");
});

console.log(`\n${passed} passed, ${failures.length} failed`);
await fetch(`${CDP}/json/close/${target.id}`).catch(() => {});
process.exit(failures.length ? 1 : 0);
