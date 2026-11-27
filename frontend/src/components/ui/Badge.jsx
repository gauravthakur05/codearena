const difficultyTone = {
  EASY: "text-verdict-ok",
  MEDIUM: "text-verdict-warn",
  HARD: "text-verdict-bad",
};

const verdictTone = {
  ACCEPTED: "text-verdict-ok",
  WRONG_ANSWER: "text-verdict-bad",
  RUNTIME_ERROR: "text-verdict-bad",
  COMPILATION_ERROR: "text-verdict-warn",
  TIME_LIMIT_EXCEEDED: "text-verdict-warn",
  MEMORY_LIMIT_EXCEEDED: "text-verdict-warn",
  INTERNAL_ERROR: "text-verdict-bad",
  PENDING: "text-ink-muted",
  RUNNING: "text-ink-soft",
};

const label = (value) =>
  value.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export function DifficultyBadge({ difficulty }) {
  return <span className={`text-sm ${difficultyTone[difficulty]}`}>{label(difficulty)}</span>;
}

export function VerdictBadge({ verdict }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm ${verdictTone[verdict] ?? "text-ink-soft"}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {label(verdict)}
    </span>
  );
}
