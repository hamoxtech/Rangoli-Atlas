/** Honest placeholder for a list with nothing in it yet. */
export default function EmptyState({ title, children, action }) {
  return (
    <div className="bg-dot-grid border border-dashed border-rule px-6 py-14 text-center">
      <div className="mx-auto max-w-md bg-paper px-4 py-4">
        <h2 className="text-2xl">{title}</h2>
        {children && <div className="mt-2 text-ink-muted">{children}</div>}
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
}
