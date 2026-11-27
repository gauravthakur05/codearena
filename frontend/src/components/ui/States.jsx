export function EmptyState({ title, hint, action }) {
  return (
    <div className="border border-dashed border-line px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {hint && <p className="mt-1 text-sm text-ink-soft max-w-sm mx-auto">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="border border-line bg-card px-4 py-3 text-sm flex items-center justify-between gap-4">
      <span className="text-verdict-bad">{message}</span>
      {onRetry && <button onClick={onRetry} className="text-ink-soft hover:text-ink underline">Try again</button>}
    </div>
  );
}

export function Loading({ label = "Loading" }) {
  return (
    <div role="status" className="flex items-center gap-2 py-10 justify-center text-sm text-ink-muted">
      <span className="size-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
      {label}
    </div>
  );
}
