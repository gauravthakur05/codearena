import { useState } from "react";
import { Link } from "react-router-dom";
import { VerdictBadge } from "../components/ui/Badge";
import { Async, PageHeader, Pager } from "../components/ui/Page";
import { EmptyState } from "../components/ui/States";
import { api } from "../lib/api";
import { formatDate, formatMemory, label } from "../lib/format";
import { useFetch } from "../lib/useFetch";

const VERDICTS = ["ACCEPTED", "WRONG_ANSWER", "TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED", "RUNTIME_ERROR", "COMPILATION_ERROR"];
const selectClass = "bg-panel border border-line px-2 py-1 text-sm";

export default function Submissions() {
  const [verdict, setVerdict] = useState("");
  const [problemSlug, setProblemSlug] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const problems = useFetch("/problems", { pageSize: 50 });
  const list = useFetch("/submissions", { ...(verdict && { verdict }), ...(problemSlug && { problemSlug }), page });

  async function toggleCode(id) {
    if (open?.id === id) return setOpen(null);
    const { data } = await api.get(`/submissions/${id}`);
    setOpen(data.submission);
  }
  const filter = (setter) => (e) => { setter(e.target.value); setPage(1); setOpen(null); };

  return (
    <>
      <PageHeader title="Submissions" action={
        <div className="flex gap-2">
          <select className={selectClass} value={problemSlug} onChange={filter(setProblemSlug)}>
            <option value="">All problems</option>
            {problems.data?.items.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
          </select>
          <select className={selectClass} value={verdict} onChange={filter(setVerdict)}>
            <option value="">All verdicts</option>
            {VERDICTS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
          </select>
        </div>
      } />
      <Async state={list}>
        {(data) => data.items.length === 0 ? (
          <EmptyState title="No submissions found" hint="Solve a problem and your attempts will show up here." action={<Link className="underline text-sm" to="/problems">Browse problems</Link>} />
        ) : (
          <>
            <div className="divide-y divide-line/60 text-sm">
              {data.items.map((s) => (
                <div key={s.id} className="py-3">
                  <button className="w-full grid grid-cols-2 md:grid-cols-6 gap-2 text-left hover:text-accent" onClick={() => toggleCode(s.id)}>
                    <span>{s.problem.title}</span><VerdictBadge verdict={s.verdict} />
                    <span className="text-ink-soft">{s.language}</span>
                    <span className="text-ink-soft">{s.timeMs != null ? `${s.timeMs} ms` : "–"}</span>
                    <span className="text-ink-soft">{formatMemory(s.memoryKb)}</span>
                    <span className="text-ink-muted">{formatDate(s.createdAt)}</span>
                  </button>
                  {open?.id === s.id && (
                    <>
                      <pre className="mt-3 bg-panel border border-line p-3 font-mono text-xs overflow-x-auto">{open.code}</pre>
                      <Link className="text-xs text-ink-soft underline mt-2 inline-block" to={`/problems/${s.problem.slug}`}>Open problem</Link>
                    </>
                  )}
                </div>
              ))}
            </div>
            <Pager page={page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
          </>
        )}
      </Async>
    </>
  );
}
