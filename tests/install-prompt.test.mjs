import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { INSTALL_RULES, allowedByHistory, engagementWait, isIosSafari, recordVisit } from "../lib/install-prompt.js";

const DAY = 24 * 60 * 60 * 1000;

describe("install card: engagement", () => {
  it("records distinct pages for this visit", () => {
    let visit = recordVisit(null, "/", 1000);
    visit = recordVisit(visit, "/designs", 2000);
    visit = recordVisit(visit, "/designs", 3000);
    assert.deepEqual(visit, { start: 1000, pages: ["/", "/designs"] });
    assert.deepEqual(recordVisit({ junk: true }, "/", 5), { start: 5, pages: ["/"] }, "bad stored data starts over");
  });

  it("is not offered on the first page or two", () => {
    assert.equal(engagementWait({ start: 0, pages: ["/"] }, 60_000), null);
    assert.equal(engagementWait({ start: 0, pages: ["/", "/about"] }, 60_000), null);
  });

  it("waits for enough pages or designs, and a little time", () => {
    const three = { start: 0, pages: ["/", "/designs", "/about"] };
    assert.equal(engagementWait(three, 10_000), INSTALL_RULES.minSeconds * 1000 - 10_000);
    assert.equal(engagementWait(three, 40_000), 0);
    assert.equal(engagementWait({ start: 0, pages: ["/kolam/a", "/kolam/b"] }, 40_000), 0, "two designs");
  });
});

describe("install card: history", () => {
  it("never after installing, and not again within the cooldown", () => {
    const now = 100 * DAY;
    assert.equal(allowedByHistory(null, now), true);
    assert.equal(allowedByHistory({ installed: true }, now), false);
    assert.equal(allowedByHistory({ dismissedAt: now - 5 * DAY }, now), false);
    assert.equal(allowedByHistory({ dismissedAt: now - (INSTALL_RULES.cooldownDays + 1) * DAY }, now), true);
  });
});

describe("install card: iOS Safari", () => {
  const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
  it("detects Safari on iPhone and iPadOS", () => {
    assert.equal(isIosSafari({ userAgent: safari }), true);
    const ipad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
    assert.equal(isIosSafari({ userAgent: ipad, platform: "MacIntel", maxTouchPoints: 5 }), true);
  });
  it("leaves out other browsers and desktop Safari", () => {
    assert.equal(isIosSafari({ userAgent: safari.replace("Version/17.5", "CriOS/126.0") }), false);
    assert.equal(isIosSafari({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15", platform: "MacIntel", maxTouchPoints: 0 }), false);
    assert.equal(isIosSafari({ userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36" }), false);
  });
});
