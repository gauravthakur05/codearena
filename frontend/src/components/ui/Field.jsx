export const inputClass =
  "w-full bg-panel border border-line px-3 py-2 text-sm placeholder:text-ink-muted focus:border-accent outline-none";

export function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm text-ink-soft">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}
