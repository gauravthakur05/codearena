import { ErrorState, Loading } from "./States";

export function PageHeader({ title, action, subtitle }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-ink-soft mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint }) {
  return (
    <div className="border border-line bg-card px-4 py-3">
      <p className="text-xs uppercase tracking-wide text-ink-muted">{label}</p>
      <p className="text-2xl font-semibold mt-1 tabular-nums">{value}</p>
      {hint && <p className="text-xs text-ink-soft mt-0.5">{hint}</p>}
    </div>
  );
}

// Renders loading / error states for a useFetch result, then the children.
export function Async({ state, children }) {
  if (state.error) return <ErrorState message={state.error} onRetry={state.reload} />;
  if (!state.data) return <Loading />;
  return children(state.data);
}

export function Pager({ page, pageSize, total, onChange }) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center gap-3 text-sm text-ink-soft pt-3">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="disabled:opacity-40 hover:text-ink">Previous</button>
      <span>Page {page} of {last}</span>
      <button disabled={page >= last} onClick={() => onChange(page + 1)} className="disabled:opacity-40 hover:text-ink">Next</button>
    </div>
  );
}
