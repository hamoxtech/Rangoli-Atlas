"use client";

import { useRef } from "react";
import Icon from "@/components/ui/Icon";

/**
 * Wraps the artwork preview with a "View larger" control that opens the
 * design full-screen in a native modal <dialog> (Escape and the close button
 * close it; pinch-zoom still works on phones). The preview image stays
 * outside the button, so its alt text is read and indexed normally.
 */
export default function ArtworkViewer({ image, title, children }) {
  const ref = useRef(null);
  const open = () => ref.current?.showModal();
  const close = () => ref.current?.close();

  return (
    <>
      <div className="relative">
        {children}
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          className="group absolute inset-0 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
        >
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-2 bg-paper/95 px-3 py-2 text-sm font-medium text-ink shadow-sm group-hover:text-terracotta">
            <Icon name="expand" className="size-4" />
            View larger
          </span>
        </button>
      </div>

      <dialog
        ref={ref}
        aria-label={`${title}, full size`}
        onClick={(event) => event.target === ref.current && close()}
        className="m-0 h-dvh max-h-none w-full max-w-none flex-col bg-ink p-0 text-paper backdrop:bg-ink/80 open:flex"
      >
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <p className="truncate font-display text-xl">{title}</p>
          <button
            type="button"
            onClick={close}
            className="inline-flex size-11 shrink-0 items-center justify-center hover:text-mustard focus-visible:outline-2 focus-visible:outline-mustard"
          >
            <Icon name="close" className="size-6" />
            <span className="sr-only">Close</span>
          </button>
        </div>
        {/* Clicks on the padding around the image close the viewer, like the backdrop. */}
        <div className="flex min-h-0 flex-1 items-center justify-center p-3 sm:p-6" onClick={close}>
          {/* Full-size original, shown as-is. loading="lazy": inside the closed
              dialog it isn't fetched until the viewer is opened. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- the original file, deliberately unresized */}
          <img
            src={image.src}
            loading="lazy"
            alt={image.alt}
            width={image.width}
            height={image.height}
            onClick={(event) => event.stopPropagation()}
            className="max-h-full w-auto max-w-full object-contain"
          />
        </div>
        <p className="px-4 pb-4 text-center text-sm text-paper/70 sm:pb-6">
          <a href={image.src} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-mustard">
            Open the full-size image in a new tab
          </a>
        </p>
      </dialog>
    </>
  );
}
