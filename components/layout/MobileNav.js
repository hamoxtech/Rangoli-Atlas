"use client";

import { useEffect, useId, useState } from "react";
import NavLinks from "@/components/layout/NavLinks";
import Icon from "@/components/ui/Icon";

/** Disclosure menu for small screens. Closes on navigation and on Escape. */
export default function MobileNav({ items }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-11 items-center justify-center text-ink"
      >
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        <Icon name={open ? "close" : "menu"} className="size-6" />
      </button>
      <nav
        id={menuId}
        aria-label="Main"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-rule bg-paper shadow-[0_12px_24px_-16px_rgb(42_31_26/0.35)]"
      >
        <NavLinks
          items={items}
          onNavigate={() => setOpen(false)}
          className="mx-auto flex max-w-6xl flex-col divide-y divide-rule px-4 py-2 sm:px-6"
          linkClassName="block py-4 font-display text-2xl"
        />
      </nav>
    </div>
  );
}
