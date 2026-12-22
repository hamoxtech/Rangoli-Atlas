"use client";

import { useEffect, useId, useRef } from "react";
import FilterPanel from "@/components/explore/FilterPanel";
import Icon from "@/components/ui/Icon";

/**
 * Full-height filter sheet for phones and tablets, using a native modal
 * <dialog> (focus is contained, Escape closes it, the page behind is inert).
 * Filters apply as they are ticked; the footer button shows the live count.
 */
export default function FilterDialog({ open, onClose, total, onClearAll, canClear, ...panelProps }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-sm flex-col bg-paper p-0 text-ink backdrop:bg-ink/40 open:flex"
    >
      <div className="flex items-center justify-between border-b border-rule px-5 py-3">
        <h2 id={titleId} className="text-2xl">
          Filters
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close filters"
          className="-mr-2 inline-flex size-11 items-center justify-center"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-6">
        <FilterPanel {...panelProps} />
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-rule px-5 py-4">
        <button
          type="button"
          onClick={onClearAll}
          disabled={!canClear}
          className="min-h-12 border border-ink/25 text-[0.95rem] font-semibold disabled:opacity-40"
        >
          Clear all
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-12 bg-terracotta text-[0.95rem] font-semibold text-white hover:bg-terracotta-strong"
        >
          Show {total} {total === 1 ? "design" : "designs"}
        </button>
      </div>
    </dialog>
  );
}
