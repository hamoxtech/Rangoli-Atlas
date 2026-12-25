"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { BUTTON_BASE, BUTTON_VARIANTS } from "@/components/ui/ButtonLink";
import Icon from "@/components/ui/Icon";
import { SESSION_KEYS, STORAGE_KEYS } from "@/constants/storage";
import { allowedByHistory, engagementWait, isIosSafari, recordVisit } from "@/lib/install-prompt";

/**
 * "Keep Rangoli Atlas close!": a small card offering to install the site,
 * shown only after some browsing (lib/install-prompt.js), never on arrival.
 *
 * - Chrome, Edge, Samsung Internet…: the browser's install event is held
 *   and only used when the visitor presses "Install App".
 * - Safari on iPhone/iPad has no such event, so the card explains Share →
 *   Add to Home Screen instead of offering a button that can't install.
 * - Other browsers, or when already installed: nothing is shown.
 *
 * "Maybe Later" hides it for 30 days (localStorage). Renders nothing on the
 * server and until the browser has decided, so there is no hydration
 * mismatch. Mounted once in the root layout.
 */
const noSubscribe = () => () => {};

function readJson(storage, key) {
  try {
    return JSON.parse(storage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function writeJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked (private mode, settings): the card just may show again.
  }
}

/** Running as an installed app already? */
function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

export default function InstallPrompt() {
  const pathname = usePathname();
  const titleId = useId();
  const textId = useId();
  const installEvent = useRef(null);
  const [nativeReady, setNativeReady] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [closed, setClosed] = useState(false);

  // Browser facts, read only on the client (server snapshot: not eligible).
  const eligible = useSyncExternalStore(
    noSubscribe,
    () => !isStandalone() && allowedByHistory(readJson(window.localStorage, STORAGE_KEYS.installPrompt), Date.now()),
    () => false,
  );
  const ios = useSyncExternalStore(
    noSubscribe,
    () => isIosSafari({ userAgent: navigator.userAgent, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints }),
    () => false,
  );

  // Hold the browser's install event until the visitor asks for it.
  useEffect(() => {
    if (!eligible) return undefined;
    const onBeforeInstall = (event) => {
      event.preventDefault();
      installEvent.current = event;
      setNativeReady(true);
    };
    const onInstalled = () => {
      installEvent.current = null;
      writeJson(window.localStorage, STORAGE_KEYS.installPrompt, { installed: true });
      setNativeReady(false);
      setClosed(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [eligible]);

  // Count pages seen this visit; become "engaged" once the rules are met.
  useEffect(() => {
    if (!eligible) return undefined;
    const visit = recordVisit(readJson(window.sessionStorage, SESSION_KEYS.visit), pathname, Date.now());
    writeJson(window.sessionStorage, SESSION_KEYS.visit, visit);
    const wait = engagementWait(visit, Date.now());
    if (wait === null) return undefined;
    const timer = window.setTimeout(() => setEngaged(true), wait);
    return () => window.clearTimeout(timer);
  }, [eligible, pathname]);

  const mode = nativeReady ? "native" : ios ? "ios" : null;
  if (!eligible || !engaged || closed || !mode || pathname === "/offline") return null;

  function later() {
    writeJson(window.localStorage, STORAGE_KEYS.installPrompt, { dismissedAt: Date.now() });
    setClosed(true);
  }

  async function install() {
    const event = installEvent.current;
    installEvent.current = null; // The browser allows one prompt per event.
    setClosed(true);
    if (!event) return;
    try {
      await event.prompt();
      const choice = await event.userChoice;
      // Declined in the browser's own dialog: treat it as "Maybe Later".
      if (choice?.outcome !== "accepted") writeJson(window.localStorage, STORAGE_KEYS.installPrompt, { dismissedAt: Date.now() });
    } catch {
      // The browser refused to show its dialog; nothing else to do.
    }
  }

  return (
    <section
      aria-labelledby={titleId}
      aria-describedby={textId}
      onKeyDown={(event) => event.key === "Escape" && later()}
      className="install-card fixed inset-x-3 bottom-3 z-40 border border-ink/15 bg-paper-raised p-4 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.35)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm sm:p-5"
    >
      <div className="flex gap-3">
        <Icon name="phone" className="mt-0.5 size-6 shrink-0 text-terracotta" />
        <div className="min-w-0">
          <h2 id={titleId} className="font-display text-xl leading-snug">
            Keep Rangoli Atlas close!
          </h2>
          <p id={textId} className="mt-1 text-[0.95rem] leading-relaxed text-ink-muted">
            Install Rangoli Atlas for a convenient way to revisit your favourite Kolam and Rangoli collections.
          </p>
          {mode === "ios" && (
            <p className="mt-2 text-[0.95rem] leading-relaxed text-ink">
              In Safari, tap <Icon name="share" className="inline size-4 align-[-0.15em]" />{" "}
              <strong className="font-semibold">Share</strong>, then{" "}
              <Icon name="addBox" className="inline size-4 align-[-0.15em]" />{" "}
              <strong className="font-semibold">Add to Home Screen</strong>.
            </p>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={later}
          data-track="install_prompt_later"
          className="min-h-11 px-4 font-semibold text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-terracotta"
        >
          {mode === "ios" ? "Got it" : "Maybe Later"}
        </button>
        {mode === "native" && (
          <button
            type="button"
            onClick={install}
            data-track="install_prompt_install"
            className={`${BUTTON_BASE} ${BUTTON_VARIANTS.primary} min-h-11 px-5`}
          >
            Install App
          </button>
        )}
      </div>
    </section>
  );
}
