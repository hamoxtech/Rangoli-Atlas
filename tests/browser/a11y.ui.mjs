/**
 * Accessibility and responsive checks in a real browser, at 360, 390, 768,
 * 1024 and 1440 px, on every kind of page:
 *
 * - no sideways scrolling; images have alt text; every control has a name;
 *   touch targets at least 24×24 px (WCAG 2.2 AA); no duplicate ids;
 * - text contrast at least 4.5:1 (3:1 for large text), measured against the
 *   real background colour;
 * - keyboard: skip link first, a visible focus indicator on everything Tab
 *   reaches, the phone menu and filter dialog open, trap and close with
 *   Escape, returning focus;
 * - prefers-reduced-motion turns transitions off.
 *
 * Needs a production server (APP_URL) and a browser with a debugging port
 * (CDP_URL), as for tests/browser/explore.ui.mjs.
 */
const BASE = process.env.APP_URL ?? "http://localhost:3000";
const CDP = process.env.CDP_URL ?? "http://localhost:9222";
const WIDTHS = [360, 390, 768, 1024, 1440];
const PAGES = [
  "/", "/designs", "/kolam/nine-dot-knot", "/kolam/five-colour-square", "/categories", "/categories/sikku-kolam",
  "/collections", "/collections/beginner", "/occasions", "/occasions/pongal", "/favourites", "/about", "/offline", "/kolam/not-a-design",
];

const target = await (await fetch(`${CDP}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (pending.has(message.id)) {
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
// Enter needs its text ("\r") or the browser never activates the button.
const key = async (k, code, keyCode, modifiers = 0) => {
  const text = k === "Enter" ? "\r" : undefined;
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: keyCode, modifiers, ...(text && { text }) });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode, modifiers });
  await sleep(60);
};
const tab = () => key("Tab", "Tab", 9);
const escape = () => key("Escape", "Escape", 27);
const setWidth = (width) => send("Emulation.setDeviceMetricsOverride", { width, height: width < 768 ? 800 : 900, deviceScaleFactor: 1, mobile: width < 768 });
const open = async (path) => {
  await send("Page.navigate", { url: BASE + path });
  await sleep(400);
  for (let i = 0; i < 100; i++) {
    if (await evaluate(`document.readyState === "complete"`).catch(() => false)) break;
    await sleep(50);
  }
  if (path === "/designs") {
    for (let i = 0; i < 100 && !(await evaluate(`!!document.querySelector('p[role=status][aria-live]')?.textContent`)); i++) await sleep(50);
  }
  await sleep(300);
};

const failures = [];
let passed = 0;
function check(name, ok, detail = "") {
  if (ok) passed++;
  else failures.push(`${name}${detail ? `: ${detail}` : ""}`);
}

/* Page audit, run inside the page. Returns a list of problems per rule. */
const AUDIT = `(() => {
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && !el.closest("[hidden],dialog:not([open]),[aria-hidden=true]"); };
  const label = (el) => (el.getAttribute("aria-label") || (el.getAttribute("aria-labelledby") || "").split(" ").map((i) => document.getElementById(i)?.textContent ?? "").join(" ") || el.textContent || el.getAttribute("title") || (el.labels?.[0]?.textContent ?? "") || el.querySelector("img[alt]")?.alt || "").trim();
  const describe = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.getAttribute("href") ? "[" + el.getAttribute("href") + "]" : "") + " '" + (label(el) || "").slice(0, 30) + "'";
  const out = { overflow: [], alt: [], names: [], targets: [], ids: [], contrast: [], landmarks: [] };

  if (document.documentElement.scrollWidth > innerWidth + 1) {
    const wide = [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && visible(el)).slice(0, 3).map(describe);
    out.overflow.push(document.documentElement.scrollWidth + "px > " + innerWidth + "px: " + wide.join(", "));
  }
  for (const img of document.querySelectorAll("img")) {
    if (!img.hasAttribute("alt")) out.alt.push(img.src.split("/").pop() + " has no alt");
    else if (img.alt.trim() === "" && !img.closest("[data-decorative],[aria-hidden=true]") && !img.hasAttribute("data-decorative")) out.alt.push(img.src.split("/").pop() + " has empty alt but isn't marked decorative");
  }
  const controls = [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]")];
  for (const el of controls) {
    if (!visible(el)) continue;
    if (!label(el)) out.names.push(describe(el));
    // WCAG 2.5.8: 24×24 px, except links inside a sentence or paragraph.
    // A control inside its own <label> is targeted by the whole label.
    // Visually hidden controls (the skip link until focused) are exempt.
    if (el.closest(".sr-only") || el.classList.contains("sr-only")) continue;
    const wrapping = el.closest("label");
    const r = (wrapping ?? el).getBoundingClientRect();
    const inline = el.tagName === "A" && getComputedStyle(el).display === "inline" && el.closest("p,li,dd,span,figcaption") && el.parentElement.textContent.trim().length > el.textContent.trim().length;
    if (!inline && (r.width < 24 || r.height < 24)) out.targets.push(describe(el) + " " + Math.round(r.width) + "×" + Math.round(r.height));
  }
  const seen = new Map();
  for (const el of document.querySelectorAll("[id]")) seen.set(el.id, (seen.get(el.id) ?? 0) + 1);
  for (const [i, n] of seen) if (n > 1) out.ids.push(i + " ×" + n);

  if (document.documentElement.lang !== "en-IN" && document.documentElement.lang !== "en") out.landmarks.push("html lang is " + document.documentElement.lang);
  if (document.querySelectorAll("main").length !== 1) out.landmarks.push("main landmarks: " + document.querySelectorAll("main").length);
  if (!document.querySelector("header") || !document.querySelector("footer") || !document.querySelector("nav")) out.landmarks.push("missing header, nav or footer");

  // Contrast: elements with their own text, against the first opaque background behind them.
  // Let the browser convert any CSS colour (rgb, oklab, oklch…) to RGBA.
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = (c) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = "rgba(0,0,0,0)";
    canvas.fillStyle = c;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (top, bottom) => { const a = top[3] ?? 1; return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)); };
  const backgroundOf = (el) => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== "none") return null; // over an image: can't measure
      const c = rgb(s.backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] >= 0.999) break; }
    }
    let colour = [255, 255, 255];
    for (const layer of layers.reverse()) colour = blend(layer, colour);
    if (layers.length === 0) return colour;
    return colour;
  };
  const texts = [...document.querySelectorAll("body *")].filter((el) => visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !el.closest(".sr-only,svg"));
  for (const el of texts) {
    const s = getComputedStyle(el);
    const bg = backgroundOf(el);
    if (!bg) continue;
    const fg = blend(rgb(s.color), bg);
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) out.contrast.push(describe(el) + " " + ratio.toFixed(2) + ":1 (" + s.color + " on rgb(" + bg.map(Math.round).join(",") + "))");
  }
  return out;
})()`;

for (const width of WIDTHS) {
  await setWidth(width);
  for (const path of PAGES) {
    await open(path);
    const result = await evaluate(AUDIT);
    const at = `${path} @${width}px`;
    check(`${at} no sideways scroll`, result.overflow.length === 0, result.overflow.join("; "));
    check(`${at} tap targets ≥ 24px`, result.targets.length === 0, result.targets.slice(0, 5).join("; "));
    if (width === 390 || width === 1440) {
      check(`${at} image alt text`, result.alt.length === 0, result.alt.join("; "));
      check(`${at} every control has a name`, result.names.length === 0, result.names.join("; "));
      check(`${at} unique ids`, result.ids.length === 0, result.ids.join("; "));
      check(`${at} landmarks and lang`, result.landmarks.length === 0, result.landmarks.join("; "));
      check(`${at} text contrast`, result.contrast.length === 0, result.contrast.slice(0, 5).join("; "));
    }
  }
}

/* ---------- Keyboard ---------- */

const FOCUS_VISIBLE = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return { ok: false, what: "nothing focused" };
  const ring = (s) => (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== "none");
  // The ring may be on the element, its ::before/::after (card links), or a
  // wrapper styled with :focus-within (the search field).
  const wrappers = [el.parentElement, el.parentElement?.parentElement].filter((n) => n && n.matches(":focus-within"));
  const ok = ring(getComputedStyle(el)) || ring(getComputedStyle(el, "::after")) || ring(getComputedStyle(el, "::before")) || wrappers.some((n) => ring(getComputedStyle(n)));
  return { ok, what: el.tagName.toLowerCase() + (el.type ? "[" + el.type + "]" : "") + " " + (el.getAttribute("aria-label") || el.labels?.[0]?.textContent || el.textContent || el.placeholder || "").trim().slice(0, 30) };
})()`;

for (const [path, width] of [["/", 1440], ["/designs", 1440], ["/kolam/nine-dot-knot", 1440], ["/", 390]]) {
  await setWidth(width);
  await open(path);
  await evaluate(`document.activeElement?.blur(); window.scrollTo(0, 0); true`);
  const missing = [];
  let first = null;
  for (let i = 0; i < 25; i++) {
    await tab();
    const focus = await evaluate(FOCUS_VISIBLE);
    if (i === 0) first = focus.what;
    if (!focus.ok) missing.push(focus.what);
  }
  check(`${path} @${width}px skip link is the first Tab stop`, /skip/i.test(first ?? ""), first);
  check(`${path} @${width}px visible focus on every Tab stop`, missing.length === 0, [...new Set(missing)].join("; "));
}

// Phone menu: opens from the keyboard, Escape closes it and returns focus.
await setWidth(390);
await open("/");
await evaluate(`document.querySelector('header button[aria-expanded]').focus(); true`);
await key("Enter", "Enter", 13);
await sleep(200);
check("phone menu opens from the keyboard", await evaluate(`document.querySelector('header button[aria-expanded]').getAttribute('aria-expanded') === 'true'`));
await escape();
await sleep(200);
check(
  "phone menu closes with Escape and returns focus",
  await evaluate(`document.querySelector('header button[aria-expanded]').getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('header button[aria-expanded]')`),
);

// Filter dialog on Explore: modal, Escape closes, focus returns to "Filters".
await open("/designs");
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith('Filters')).focus(); true`);
await key("Enter", "Enter", 13);
await sleep(300);
check("filter dialog opens as a modal", await evaluate(`!!document.querySelector('dialog[open]') && document.querySelector('dialog[open]').contains(document.activeElement)`));
for (let i = 0; i < 40; i++) await tab();
check("focus stays inside the open filter dialog", await evaluate(`document.querySelector('dialog[open]')?.contains(document.activeElement) ?? false`));
await escape();
await sleep(300);
check(
  "filter dialog closes with Escape and focus returns to Filters",
  await evaluate(`!document.querySelector('dialog[open]') && document.activeElement?.textContent.trim().startsWith('Filters')`),
);

// Artwork viewer on a design page.
await setWidth(1440);
await open("/kolam/nine-dot-knot");
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('View larger')).focus(); true`);
await key("Enter", "Enter", 13);
await sleep(300);
check("artwork viewer opens from the keyboard", await evaluate(`!!document.querySelector('dialog[open]')`));
check("full-size image loads once the viewer opens", await evaluate(`(async () => { const img = document.querySelector('dialog[open] img'); if (!img) return false; for (let i = 0; i < 40 && !img.complete; i++) await new Promise(r => setTimeout(r, 50)); return img.complete && img.naturalWidth > 0; })()`));
await escape();
await sleep(200);
check("artwork viewer closes with Escape and returns focus", await evaluate(`!document.querySelector('dialog[open]') && document.activeElement?.textContent.includes('View larger')`));

/* ---------- Reduced motion ---------- */

await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await open("/");
check(
  "prefers-reduced-motion: transitions are switched off",
  await evaluate(`[...document.querySelectorAll('a, img, svg')].every(el => getComputedStyle(el).transitionDuration.split(',').every(d => parseFloat(d) <= 0.0001))`),
);
check("prefers-reduced-motion: no running animations", await evaluate(`document.getAnimations().filter(a => a.playState === 'running').length === 0`));
await send("Emulation.setEmulatedMedia", { features: [] });

console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log(`✖ ${failure}`);
ws.close();
process.exit(failures.length ? 1 : 0);
