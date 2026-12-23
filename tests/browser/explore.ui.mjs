/**
 * Browser checks for the Explore page and design pages, driven over the Chrome DevTools
 * Protocol with Node's built-in WebSocket (no test packages needed).
 *
 * 1. npm run build && npm run start           (serves http://localhost:3000)
 * 2. Start Chrome or Edge with a debugging port, e.g.
 *      chrome --headless=new --remote-debugging-port=9222 about:blank
 * 3. npm run test:ui
 *
 * Override with APP_URL=… and CDP_URL=… if you use other ports.
 * Expected results are computed from data/*.json with lib/explore.js, so the
 * checks stay correct as designs are added.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = fileURLToPath(new URL("../..", import.meta.url)).replace(/[\\/]$/, "");
const BASE = process.env.APP_URL ?? "http://localhost:3000";
const CDP = process.env.CDP_URL ?? "http://localhost:9222";
const X = await import(pathToFileURL(`${ROOT}/lib/explore.js`));
const { DIFFICULTY_LEVELS } = await import(pathToFileURL(`${ROOT}/constants/designs.js`));
const load = (n) => JSON.parse(readFileSync(`${ROOT}/data/${n}.json`, "utf8"));
const config = load("explore");
const lookups = { categories: load("categories"), occasions: load("occasions"), families: load("families"), difficulties: DIFFICULTY_LEVELS };
const records = load("designs").map((d) => X.toExploreRecord(d, lookups));

const target = await (await fetch(`${CDP}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; const t = setTimeout(() => { pending.delete(i); rej(new Error("CDP timeout: " + method)); }, 15000); pending.set(i, (m) => { clearTimeout(t); m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result); }); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const evaluate = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? expr); return r.result.value; };
const waitFor = async (expr, label, timeout = 5000) => { const end = Date.now() + timeout; while (Date.now() < end) { if (await evaluate(expr).catch(() => false)) return; await sleep(50); } throw new Error("Timed out: " + label); };
// The gallery's own result count (cards have their own sr-only live regions).
const COUNT = "p[role=status][aria-live]";
// Ready once the interactive gallery has replaced the static first page,
// which has no live count. Waiting for any [role=status] was a race: the
// static cards' save buttons match it before the gallery takes over.
const goto = async (path) => { await send("Page.navigate", { url: BASE + path }); await sleep(300); await waitFor(`document.readyState === "complete" && !!document.querySelector('${COUNT}')?.textContent`, "page " + path, 10000); await sleep(150); };
// Scrolls the element into view, then waits until its position is the same
// on two consecutive frames before clicking. The filter panel is sticky with
// its own scroll area, and clicking on a still-settling position sometimes
// hit the neighbouring option.
const clickAt = async (selector) => {
  const box = await evaluate(`(async () => {
    const el = document.querySelector(${JSON.stringify(selector)});
    el.scrollIntoView({ block: "center" });
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const centre = () => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    let previous = centre();
    for (let i = 0; i < 20; i++) {
      await frame();
      const now = centre();
      if (now.x === previous.x && now.y === previous.y) return now;
      previous = now;
    }
    return previous;
  })()`);
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 });
};
const countText = () => evaluate(`document.querySelector('${COUNT}').textContent`);
const cardSlugs = () => evaluate(`[...document.querySelectorAll('main ul a[href^="/kolam/"]')].map(a => a.getAttribute('href').split('/').pop())`);
const search = () => evaluate(`location.search`);
let passed = 0; const failures = [];
async function check(name, fn) { try { await fn(); passed++; console.log("✔ " + name); } catch (e) { failures.push(name); console.log("✖ " + name + "\n    " + e.message); } }
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const expected = (qs) => X.findDesigns(records, X.parseState(new URLSearchParams(qs), config), config);
const countLabel = (total, filtered) => `${total} ${total === 1 ? "design" : "designs"}${filtered ? " found" : ""}`;

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });

await check("initial load: count, first page, Load more", async () => {
  await goto("/designs");
  eq(await countText(), countLabel(records.length, false), "count");
  eq(await cardSlugs(), expected("").visible.map((r) => r.slug), "first page order");
  eq(await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === ${JSON.stringify(`Load ${Math.min(config.pageSize, records.length - config.pageSize)} more`)})`), records.length > config.pageSize, "load more button");
});

await check("URL-driven: 60 random filter/sort/search combinations match the logic", async () => {
  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const queries = ["", "", "", "pongal", "diamond", "5", "loops", "white"];
  for (let i = 0; i < 60; i++) {
    const state = X.emptyState(config);
    for (const g of config.filters) state.filters[g.id] = g.options.map((o) => o.id).filter(() => rand() < 0.3);
    state.sort = config.sorts[Math.floor(rand() * config.sorts.length)].id;
    state.q = queries[Math.floor(rand() * queries.length)];
    const qs = X.serializeState(state, config);
    await goto("/designs" + (qs ? "?" + qs : ""));
    const exp = expected(qs);
    eq(await countText(), countLabel(exp.total, X.hasActiveCriteria(state)), "count for ?" + qs);
    if (exp.total > 0) eq(await cardSlugs(), exp.visible.map((r) => r.slug), "cards for ?" + qs);
    else eq(await evaluate(`!!document.evaluate("//h2[.='No designs match']", document, null, 9, null).singleNodeValue`), true, "empty state for ?" + qs);
  }
});

await check("clicking filters combines them and updates the URL", async () => {
  await goto("/designs");
  const clickLabel = async (group, label) => {
    await evaluate(`window.__t = [...document.querySelectorAll('aside fieldset')].find(f => f.querySelector('legend').textContent === ${JSON.stringify(group)}).querySelectorAll('label'); window.__t = [...window.__t].find(l => l.querySelector('span').textContent === ${JSON.stringify(label)}); window.__t.setAttribute('data-t','1'); true`);
    await clickAt('[data-t="1"] input'); await evaluate(`document.querySelector('[data-t]').removeAttribute('data-t')`); await sleep(150);
  };
  await clickLabel("Difficulty", "Beginner");
  await clickLabel("Difficulty", "Intermediate");
  await clickLabel("Colour", "Coloured");
  await clickLabel("Dots across", "5 dots");
  eq(await search(), "?difficulty=beginner,intermediate&dots=5&palette=colour", "url");
  const exp = expected("difficulty=beginner,intermediate&dots=5&palette=colour");
  eq(await countText(), countLabel(exp.total, true), "count");
  eq(await cardSlugs(), exp.visible.map((r) => r.slug), "cards");
  eq(await evaluate(`[...document.querySelectorAll('button[aria-label^="Remove filter"]')].length`), 4, "chips");
  await clickAt('button[aria-label="Remove filter: Colour Coloured"]'); await sleep(150);
  eq(await search(), "?difficulty=beginner,intermediate&dots=5", "chip removal");
});

await check("search is instant while typing; URL follows after a pause", async () => {
  await goto("/designs");
  await clickAt('input[type=search]');
  for (const ch of "pongal") { await send("Input.insertText", { text: ch }); await sleep(30); }
  const exp = expected("q=pongal");
  eq(await countText(), countLabel(exp.total, true), "results before URL update");
  eq(await search(), "", "URL not yet written (debounced)");
  await sleep(500);
  eq(await search(), "?q=pongal", "URL after pause");
  await clickAt('button[aria-label="Clear search"]'); await sleep(200);
  eq(await countText(), countLabel(records.length, false), "cleared");
  eq(await search(), "", "URL cleared");
});

await check("search + filters, then Clear all resets everything", async () => {
  await goto("/designs?q=diamond&difficulty=advanced&sort=name");
  eq(await countText(), countLabel(expected("q=diamond&difficulty=advanced").total, true), "count");
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Clear all' && b.offsetParent).setAttribute('data-c','1')`);
  await clickAt('[data-c="1"]'); await sleep(200);
  eq(await search(), "?sort=name", "sort kept, criteria cleared");
  eq(await evaluate(`document.querySelector('input[type=search]').value`), "", "search box empty");
  eq(await countText(), countLabel(records.length, false), "all designs");
});

await check("sorting: Most dots puts the design with the most dots first", async () => {
  await goto("/designs");
  await evaluate(`(() => { const s = document.querySelector('select'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, 'dots-desc'); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(200);
  eq((await cardSlugs())[0], expected("sort=dots-desc").visible[0].slug, "first");
  eq(await search(), "?sort=dots-desc", "url");
});

await check("Load more shows the rest, moves focus to the first new design, keeps page in URL", async () => {
  await goto("/designs");
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('Load')).setAttribute('data-l','1')`);
  await clickAt('[data-l="1"]'); await sleep(300);
  eq((await cardSlugs()).length, Math.min(records.length, config.pageSize * 2), "two pages of cards");
  eq(await evaluate(`document.activeElement.getAttribute('href')`), `/kolam/${expected("page=2").visible[config.pageSize].slug}`, "focus");
  eq(await search(), "?page=2", "url");
  eq(await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.startsWith('Load'))`), records.length > config.pageSize * 2, "button only while more remain");
});

await check("favourite button saves without navigating; card click navigates", async () => {
  await goto("/designs");
  await evaluate(`localStorage.clear()`);
  await goto("/designs");
  const first = (await cardSlugs())[0];
  await waitFor(`!document.querySelector('main ul button[aria-pressed]').disabled`, "hydrated");
  await clickAt('main ul li:first-child button[aria-pressed]'); await sleep(250);
  eq(await evaluate(`location.pathname`), "/designs", "still on Explore");
  eq(await evaluate(`localStorage.getItem('rangoli-atlas:favourites:v1')`), JSON.stringify([first]), "saved");
  eq(await evaluate(`document.querySelector('main ul li:first-child button[aria-pressed]').getAttribute('aria-pressed')`), "true", "pressed");
  eq(await evaluate(`document.querySelector('header a[aria-label^="Saved designs"]').getAttribute('aria-label')`), "Saved designs (1)", "header count");
  await clickAt('main ul li:nth-child(2) img');
  await waitFor(`location.pathname.startsWith('/kolam/')`, "navigation", 8000);
  eq(await evaluate(`location.pathname`), `/kolam/${expected("").visible[1].slug}`, "went to second design");
});

await check("returning to Explore keeps filters (URL restored)", async () => {
  await goto("/designs?palette=colour");
  await clickAt('main ul li:first-child img');
  await waitFor(`location.pathname !== '/designs'`, "nav");
  await send("Runtime.evaluate", { expression: "history.back()" });
  await waitFor(`location.pathname === '/designs'`, "back");
  await sleep(400);
  eq(await search(), "?palette=colour", "url");
  eq(await countText(), countLabel(expected("palette=colour").total, true), "count");
});

await check("empty state offers a working fix (remove a filter)", async () => {
  // Find a real combination with no results: a style with a dot-count filter it has no designs for.
  const styles = config.filters.find((g) => g.id === "category").options.filter((o) => o.match.category);
  const dots = config.filters.find((g) => g.id === "dots").options;
  let combo = null;
  for (const style of styles) for (const dot of dots) if (!combo && expected(`category=${style.id}&dots=${dot.id}`).total === 0 && expected(`dots=${dot.id}`).total > 0) combo = { style, dot };
  if (!combo) throw new Error("no empty combination in this catalogue");
  await goto(`/designs?category=${combo.style.id}&dots=${combo.dot.id}`);
  eq(await countText(), countLabel(0, true), "nothing found");
  const label = `Remove “${combo.style.label}”`;
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith(${JSON.stringify(label)})).setAttribute('data-s','1')`);
  await clickAt('[data-s="1"]'); await sleep(200);
  eq(await search(), `?dots=${combo.dot.id}`, "suggestion applied");
  eq(await countText(), countLabel(expected(`dots=${combo.dot.id}`).total, true), "results back");
});

await check("a link to Explore with new params updates the gallery (search box follows)", async () => {
  await goto("/designs");
  await clickAt('input[type=search]');
  await send("Input.insertText", { text: "pongal" }); await sleep(500);
  // Leave for a design page (client-side), then follow its "more designs at
  // this level" link back into Explore with different params.
  await clickAt('main ul li a[href^="/kolam/"]');
  await waitFor(`location.pathname.startsWith('/kolam/')`, "design page");
  await sleep(300);
  const href = await evaluate(`document.querySelector('main a[href^="/designs?difficulty="]').getAttribute('href')`);
  const params = href.split("?")[1];
  await clickAt(`main a[href="${href}"]`);
  await waitFor(`location.pathname === '/designs'`, "explore"); await sleep(400);
  eq(await search(), `?${params}`, "url");
  eq(await evaluate(`document.querySelector('input[type=search]').value`), "", "search box follows URL");
  eq(await countText(), countLabel(expected(params).total, true), "count");
});

await check("#search focuses the search box", async () => {
  await goto("/designs#search");
  await sleep(200);
  eq(await evaluate(`document.activeElement?.type`), "search", "focused");
});

await check("mobile: filter dialog, live count, no horizontal overflow", async () => {
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  await goto("/designs");
  eq(await evaluate(`document.documentElement.scrollWidth <= 375`), true, "no overflow");
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith('Filters') && b.offsetParent).setAttribute('data-f','1')`);
  await clickAt('[data-f="1"]'); await sleep(200);
  eq(await evaluate(`document.querySelector('dialog').open`), true, "dialog open");
  await evaluate(`[...document.querySelectorAll('dialog label')].find(l => l.querySelector('span').textContent === 'Coloured').setAttribute('data-m','1')`);
  await clickAt('[data-m="1"] input'); await sleep(200);
  const exp = expected("palette=colour");
  eq(await evaluate(`[...document.querySelectorAll('dialog button')].pop().textContent`), `Show ${exp.total} designs`, "live count");
  await evaluate(`[...document.querySelectorAll('dialog button')].pop().setAttribute('data-x','1')`);
  await clickAt('[data-x="1"]'); await sleep(200);
  eq(await evaluate(`document.querySelector('dialog').open`), false, "closed");
  eq(await search(), "?palette=colour", "url");
  eq(await evaluate(`document.documentElement.scrollWidth <= 375`), true, "no overflow after filtering");
  for (const path of ["/", "/kolam/sixty-one-dot-diamond", "/categories", "/favourites"]) {
    await send("Page.navigate", { url: BASE + path }); await sleep(800);
    eq(await evaluate(`document.documentElement.scrollWidth <= 375`), true, "no overflow on " + path);
  }
});

/* ---------- Design detail pages ---------- */

const guides = JSON.parse(readFileSync(`${ROOT}/data/guides.json`, "utf8"));
const DETAIL = "five-colour-square";
const openPage = async (path) => { await send("Page.navigate", { url: BASE + path }); await sleep(300); await waitFor(`document.readyState === "complete" && !!document.querySelector('h1')`, "page " + path, 10000); await sleep(300); };

await check("design page: breadcrumb, title, artwork alt, structured data", async () => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await openPage(`/kolam/${DETAIL}`);
  const design = JSON.parse(readFileSync(`${ROOT}/data/designs.json`, "utf8")).find((d) => d.slug === DETAIL);
  eq(await evaluate(`document.querySelector('h1').textContent`), design.title, "h1");
  eq(await evaluate(`[...document.querySelectorAll('nav[aria-label=Breadcrumb] li')].map(li => li.textContent.replace('/', '').trim())`), ["Home", "Explore", "Sikku Kolam", design.title], "crumbs");
  eq(await evaluate(`document.querySelector('[aria-current=page]').textContent`), design.title, "current crumb");
  eq(await evaluate(`!!document.querySelector('main img[alt="' + ${JSON.stringify(design.artwork.alt)} + '"]')`), true, "artwork alt");
  const ld = await evaluate(`JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'].map(n => n['@type'])`);
  eq(ld, ["BreadcrumbList", "ImageObject"], "json-ld");
  eq(await evaluate(`document.querySelector('link[rel=canonical]').href.endsWith('/kolam/${DETAIL}')`), true, "canonical");
});

await check("design page: View larger opens the full-size viewer; Escape closes it", async () => {
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('View larger')).setAttribute('data-v','1')`);
  await clickAt('[data-v="1"]'); await sleep(250);
  eq(await evaluate(`document.querySelector('dialog').open`), true, "open");
  eq(await evaluate(`(() => { const r = document.querySelector('dialog img').getBoundingClientRect(); return r.width > 500 && r.bottom <= innerHeight && r.right <= innerWidth; })()`), true, "fits the screen uncropped");
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(200);
  eq(await evaluate(`document.querySelector('dialog').open`), false, "closed");
  eq(await evaluate(`document.activeElement.dataset.v`), "1", "focus returns to the button");
});

await check("design page: save updates the header count; download serves the print PNG", async () => {
  await evaluate(`localStorage.clear()`); await openPage(`/kolam/${DETAIL}`);
  await evaluate(`document.querySelector('main button[aria-pressed]').setAttribute('data-s','1')`);
  await clickAt('[data-s="1"]'); await sleep(200);
  eq(await evaluate(`document.querySelector('[data-s="1"]').getAttribute('aria-pressed')`), "true", "pressed");
  eq(await evaluate(`JSON.parse(localStorage.getItem('rangoli-atlas:favourites:v1')).includes('${DETAIL}')`), true, "stored");
  const dl = await evaluate(`(async () => { const a = [...document.querySelectorAll('a[download]')].find(a => a.textContent.includes('Download PNG')); const r = await fetch(a.href); return [a.getAttribute('download'), r.status, r.headers.get('content-type')]; })()`);
  eq(dl, [`${DETAIL}.png`, 200, "image/png"], "download");
  await evaluate(`localStorage.clear()`);
});

await check("design page: dot grid shown apart from the artwork, then every guide step", async () => {
  const guide = guides[DETAIL];
  eq(await evaluate(`!!document.querySelector('#draw-heading')`), true, "guide section");
  eq(await evaluate(`!!document.querySelector('img[src="${guide.dotGrid.src}"]')`), true, "dot grid image");
  eq(await evaluate(`document.querySelectorAll('section[aria-labelledby=draw-heading] ol > li').length`), guide.steps.length, "steps");
  eq(await evaluate(`[...document.querySelectorAll('section[aria-labelledby=draw-heading] ol img')].map(i => i.getAttribute('src'))`), guide.steps.map((st) => st.image.src), "step images in order");
});

await check("design page: related designs link elsewhere, never to itself", async () => {
  const links = await evaluate(`[...document.querySelectorAll('section[aria-labelledby=related-heading] ul a[href^="/kolam/"]')].map(a => a.getAttribute('href'))`);
  eq(links.length, 4, "four related");
  eq(links.includes(`/kolam/${DETAIL}`), false, "not itself");
});

await check("design page on a phone: artwork near the top, no sideways scroll", async () => {
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 740, deviceScaleFactor: 2, mobile: true });
  for (const slug of Object.keys(guides)) {
    await send("Page.navigate", { url: `${BASE}/kolam/${slug}` }); await sleep(500);
    eq(await evaluate(`document.documentElement.scrollWidth <= 375`), true, `no overflow on ${slug}`);
    const top = await evaluate(`document.querySelector('main img').getBoundingClientRect().top`);
    if (top > 420) throw new Error(`${slug}: artwork starts at ${top}px`);
  }
});

await check("designs saved before the rename are kept (old key migrated)", async () => {
  await evaluate(`localStorage.clear(); localStorage.setItem('dot-and-lines:favourites:v1', JSON.stringify(['${DETAIL}']))`);
  await openPage(`/kolam/${DETAIL}`);
  eq(await evaluate(`document.querySelector('main button[aria-pressed]').getAttribute('aria-pressed')`), "true", "still saved");
  eq(await evaluate(`[localStorage.getItem('rangoli-atlas:favourites:v1'), localStorage.getItem('dot-and-lines:favourites:v1')]`), [JSON.stringify([DETAIL]), null], "moved to the new key");
  await evaluate(`localStorage.clear()`);
});

await check("unknown design URL shows the not-found page", async () => {
  await openPage("/kolam/not-a-real-design");
  eq(await evaluate(`document.querySelector('h1').textContent`), "Page not found", "not found");
});

console.log(`\n${passed} passed, ${failures.length} failed`);
ws.close();
process.exit(failures.length ? 1 : 0);
