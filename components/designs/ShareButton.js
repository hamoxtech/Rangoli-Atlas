"use client";

import { useState } from "react";
import { BUTTON_BASE, BUTTON_VARIANTS } from "@/components/ui/ButtonLink";
import Icon from "@/components/ui/Icon";

/** Uses the native share sheet where available, otherwise copies the link. */
export default function ShareButton({ title, path }) {
  const [status, setStatus] = useState("");

  async function handleClick() {
    const url = new URL(path, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch (error) {
      if (error?.name === "AbortError") return; // user closed the share sheet
      setStatus("Couldn't share. Copy the address from your browser instead.");
    }
    setTimeout(() => setStatus(""), 2500);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        data-track="share_design"
        data-track-design={path.split("/").pop()}
        className={`${BUTTON_BASE} ${BUTTON_VARIANTS.secondary}`}
      >
        <Icon name="share" />
        {status === "Link copied" ? "Link copied" : "Share"}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {status}
      </span>
    </>
  );
}
