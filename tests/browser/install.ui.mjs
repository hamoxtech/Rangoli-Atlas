/**
 * The install card ("Keep Rangoli Atlas close!"): not on arrival; after
 * browsing; Install App uses the browser's held event once; Maybe Later and
 * its 30-day cooldown; Escape; installed and standalone states; iPhone
 * Safari instructions; reduced motion; no interference; no console errors.
 * The browser's install event is simulated (headless browsers can't install).
 *
 *   APP_URL=http://localhost:3000 CDP_URL=http://localhost:9222 node tests/browser/install.ui.mjs
 */
const BASE = process.env.APP_URL ?? "http://localhost:3000";
const CDP = process.env.CDP_URL ?? "http://localhost:9222";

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


// Console errors and hydration warnings, for every page in this suite.
const consoleProblems = [];
ws.addEventListener("message", (event) => {
  const m = JSON.parse(event.data);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") consoleProblems.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200));
  if (m.method === "Runtime.exceptionThrown") consoleProblems.push(m.params.exceptionDetails.exception?.description?.slice(0, 200) ?? "exception");
});
await send("Runtime.enable");
await send("Page.enable");

const CARD = "section.install-card";
const KEY = "rangoli-atlas:install-prompt:v1";
const VISIT = "rangoli-atlas:visit:v1";
const DAY = 24 * 60 * 60 * 1000;
const cardShown = () => evaluate(`!!document.querySelector('${CARD}')`);
/** A visit that already meets the rules (3 pages, started a minute ago). */
const engagedVisit = () => evaluate(`sessionStorage.setItem('${VISIT}', JSON.stringify({ start: Date.now() - 60000, pages: ['/', '/designs', '/about'] })); true`);
/** The browser's install event, as Chrome/Edge fire it, with a recorded prompt(). */
const fireInstallEvent = (outcome = "accepted") => evaluate(`(() => {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  window.__prompted = 0;
  event.prompt = () => { window.__prompted++; return Promise.resolve(); };
  event.userChoice = Promise.resolve({ outcome: '${outcome}', platform: 'web' });
  window.dispatchEvent(event);
  return event.defaultPrevented;
})()`);
const fresh = async () => {
  await send("Storage.clearDataForOrigin", { origin: BASE, storageTypes: "local_storage" });
  await open(BASE + "/about");
  await evaluate(`sessionStorage.clear(); true`);
};
/** Stops the browser's own install event reaching the page (as in browsers that can't install). */
const BLOCK_REAL_EVENT = `window.addEventListener('beforeinstallprompt', (e) => { if (!e.prompt || !e.prompt.toString().includes('__prompted')) e.stopImmediatePropagation(); }, true);`;
const withScript = async (source, fn) => {
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source });
  try {
    await fn();
  } finally {
    await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  }
};
const hydrated = () => waitFor(`!!document.querySelector('#hero-search, main h1')`, "page ready");

await setWidth(1280);

await check("not shown on arrival, even when the browser offers installing", async () => {
  await fresh();
  await open(BASE + "/");
  await hydrated();
  await sleep(500);
  eq(await fireInstallEvent(), true, "install event held (preventDefault)");
  await sleep(400);
  eq(await cardShown(), false, "card on first page");
});

await check("shown after browsing, without taking focus", async () => {
  await engagedVisit();
  await open(BASE + "/categories");
  await sleep(400);
  await fireInstallEvent();
  await waitFor(`!!document.querySelector('${CARD}')`, "card");
  const text = await evaluate(`document.querySelector('${CARD}').innerText`);
  if (!text.includes("Keep Rangoli Atlas close!") || !text.includes("Install Rangoli Atlas for a convenient way to revisit your favourite Kolam and Rangoli collections.")) throw new Error(text);
  eq(await evaluate(`[...document.querySelectorAll('${CARD} button')].map(b => b.textContent.trim())`), ["Maybe Later", "Install App"], "buttons");
  eq(await evaluate(`document.activeElement === document.body || !document.querySelector('${CARD}').contains(document.activeElement)`), true, "focus not moved");
  eq(await evaluate(`(() => { const s = document.querySelector('${CARD}'); return document.getElementById(s.getAttribute('aria-labelledby'))?.textContent; })()`), "Keep Rangoli Atlas close!", "labelled");
});

await check("Install App opens the browser's install dialog once, then the card goes", async () => {
  await click(`${CARD} button[data-track="install_prompt_install"]`);
  await sleep(300);
  eq(await evaluate(`window.__prompted`), 1, "prompt() called");
  eq(await cardShown(), false, "card closed");
  await evaluate(`window.dispatchEvent(new Event('appinstalled')); true`);
  await sleep(200);
  eq(await evaluate(`JSON.parse(localStorage.getItem('${KEY}'))`), { installed: true }, "remembered as installed");
  await engagedVisit();
  await open(BASE + "/designs");
  await sleep(400);
  await fireInstallEvent();
  await sleep(400);
  eq(await cardShown(), false, "never again once installed");
});

await check("Maybe Later hides it and is remembered; it may return after 30 days", async () => {
  await fresh();
  await engagedVisit();
  await open(BASE + "/categories");
  await sleep(400);
  await fireInstallEvent();
  await waitFor(`!!document.querySelector('${CARD}')`, "card");
  await click(`${CARD} button[data-track="install_prompt_later"]`);
  await sleep(200);
  eq(await cardShown(), false, "closed");
  const saved = await evaluate(`JSON.parse(localStorage.getItem('${KEY}'))`);
  if (typeof saved?.dismissedAt !== "number") throw new Error(JSON.stringify(saved));
  await open(BASE + "/collections");
  await sleep(400);
  await fireInstallEvent();
  await sleep(400);
  eq(await cardShown(), false, "not on the next page");
  await evaluate(`localStorage.setItem('${KEY}', JSON.stringify({ dismissedAt: Date.now() - 31 * ${DAY} })); true`);
  await open(BASE + "/occasions");
  await sleep(400);
  await fireInstallEvent();
  await waitFor(`!!document.querySelector('${CARD}')`, "card after cooldown");
});

await check("Escape dismisses it from the keyboard", async () => {
  await evaluate(`document.querySelector('${CARD} button[data-track="install_prompt_later"]').focus(); true`);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(200);
  eq(await cardShown(), false, "closed by Escape");
});

await check("declining in the browser's own dialog counts as Maybe Later", async () => {
  await fresh();
  await engagedVisit();
  await open(BASE + "/categories");
  await sleep(400);
  await fireInstallEvent("dismissed");
  await waitFor(`!!document.querySelector('${CARD}')`, "card");
  await click(`${CARD} button[data-track="install_prompt_install"]`);
  await sleep(300);
  const saved = await evaluate(`JSON.parse(localStorage.getItem('${KEY}'))`);
  if (typeof saved?.dismissedAt !== "number") throw new Error(JSON.stringify(saved));
});

await check("the browser's own install event is caught (Edge fires one for this site)", async () => {
  await fresh();
  await engagedVisit();
  await open(BASE + "/categories");
  await waitFor(`!!document.querySelector('${CARD} button[data-track="install_prompt_install"]')`, "card from the real event", 15000);
});

await check("nothing when the browser can't install and it isn't iOS Safari", async () => {
  await withScript(BLOCK_REAL_EVENT, async () => {
    await fresh();
    await engagedVisit();
    await open(BASE + "/categories");
    await sleep(2000);
    eq(await cardShown(), false, "no card without an install event");
  });
});

// This Edge can't emulate display-mode, so the two signals an installed app
// gives are simulated before the page loads.
for (const [label, source] of [
  ["display-mode: standalone", `const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (q.includes('display-mode: standalone') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));`],
  ["iOS navigator.standalone", `Object.defineProperty(window.navigator, 'standalone', { value: true });`],
]) {
  await check(`already running as an installed app (${label}): never shown`, async () => {
    await withScript(source, async () => {
      await fresh();
      await engagedVisit();
      await open(BASE + "/categories");
      await sleep(400);
      await fireInstallEvent();
      await sleep(600);
      eq(await cardShown(), false, "card in standalone");
    });
  });
}

await check("iPhone Safari: Share → Add to Home Screen steps, no Install button", async () => {
  await send("Emulation.setUserAgentOverride", {
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    platform: "iPhone",
  });
  await setWidth(390);
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: BLOCK_REAL_EVENT });
  await fresh();
  await engagedVisit();
  await open(BASE + "/categories");
  await waitFor(`!!document.querySelector('${CARD}')`, "card", 5000);
  await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  const text = await evaluate(`document.querySelector('${CARD}').innerText.replace(/\\s+/g, ' ')`);
  if (!text.includes("tap Share, then Add to Home Screen")) throw new Error(text);
  eq(await evaluate(`[...document.querySelectorAll('${CARD} button')].map(b => b.textContent.trim())`), ["Got it"], "only a dismiss button");
  const box = await evaluate(`(() => { const r = document.querySelector('${CARD}').getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, w: innerWidth, h: innerHeight, btn: document.querySelector('${CARD} button').getBoundingClientRect().height }; })()`);
  if (box.l < 0 || box.r > box.w || box.b > box.h) throw new Error(`off screen ${JSON.stringify(box)}`);
  if (box.btn < 44) throw new Error(`button ${box.btn}px tall`);
  eq(await evaluate(`document.documentElement.scrollWidth - document.documentElement.clientWidth`), 0, "no sideways scroll");
  await send("Emulation.setUserAgentOverride", { userAgent: "" });
});

await check("reduced motion: the card appears without animating", async () => {
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await setWidth(1280);
  await fresh();
  await engagedVisit();
  await open(BASE + "/categories");
  await sleep(400);
  await fireInstallEvent();
  await waitFor(`!!document.querySelector('${CARD}')`, "card");
  const duration = await evaluate(`parseFloat(getComputedStyle(document.querySelector('${CARD}')).animationDuration)`);
  if (duration > 0.001) throw new Error(`animation ${duration}s`);
  await send("Emulation.setEmulatedMedia", { features: [] });
});

await check("saving a design and navigating still work with the card open", async () => {
  await fresh();
  await engagedVisit();
  await open(BASE + "/kolam/woven-twenty");
  await sleep(400);
  await fireInstallEvent();
  await waitFor(`!!document.querySelector('${CARD}')`, "card");
  await click("main button[aria-pressed][data-track^='favourite'], main button[aria-pressed]:not([data-track$='complete_day'])");
  await sleep(300);
  eq(await evaluate(`JSON.parse(localStorage.getItem('rangoli-atlas:favourites:v1') ?? '[]').includes('woven-twenty')`), true, "saved");
  await click('header a[href="/designs"]');
  await waitFor(`location.pathname === '/designs'`, "navigated");
});

await check("no console errors or hydration warnings on these pages", async () => {
  const problems = consoleProblems.filter((text) => !/Failed to load resource/.test(text));
  eq(problems, [], "console");
});

console.log(`\n${passed} passed, ${failures.length} failed`);
await fetch(`${CDP}/json/close/${target.id}`).catch(() => {});
process.exit(failures.length ? 1 : 0);
