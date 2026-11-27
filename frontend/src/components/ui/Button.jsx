const variants = {
  primary: "bg-accent text-bg hover:bg-ink",
  secondary: "bg-raised text-ink hover:bg-line border border-line",
  ghost: "text-ink-soft hover:text-ink hover:bg-raised",
};

export default function Button({ variant = "secondary", className = "", loading, children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium transition-colors
        disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <span className="size-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />}
      {children}
    </button>
  );
}
