import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DifficultyBadge } from "../components/ui/Badge";
import { Async, PageHeader, Pager } from "../components/ui/Page";
import { EmptyState } from "../components/ui/States";
import { inputClass } from "../components/ui/Field";
import { useFetch } from "../lib/useFetch";

const statusLabel = { SOLVED: "Solved", ATTEMPTED: "Attempted", UNSOLVED: "" };
const selectClass = "bg-panel border border-line px-2 py-2 text-sm";

export default function Problems() {
  const [filters, setFilters] = useState({ search: "", difficulty: "", tag: "", sort: "newest" });
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const tags = useFetch("/problems/tags");

  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(filters.search); setPage(1); }, 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const params = { ...filters, search: debouncedSearch, page };
  Object.keys(params).forEach((k) => params[k] === "" && delete params[k]);
  const list = useFetch("/problems", params);

  const set = (field) => (e) => { setFilters({ ...filters, [field]: e.target.value }); setPage(1); };

  return (
    <>
      <PageHeader title="Problems" />
      <div className="flex flex-wrap gap-2 mb-5">
        <input className={`${inputClass} flex-1 min-w-48`} placeholder="Search by title" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select className={selectClass} value={filters.difficulty} onChange={set("difficulty")}>
          <option value="">All difficulties</option><option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option>
        </select>
        <select className={selectClass} value={filters.tag} onChange={set("tag")}>
          <option value="">All topics</option>
          {tags.data?.tags.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className={selectClass} value={filters.sort} onChange={set("sort")}>
          <option value="newest">Newest</option><option value="acceptance">Highest acceptance</option><option value="popularity">Most submitted</option>
        </select>
      </div>
      <Async state={list}>
        {(data) => data.items.length === 0 ? (
          <EmptyState title="No problems match" hint="Clear a filter or search for a different title." />
        ) : (
          <>
            <table className="w-full text-sm">
              <thead className="text-left text-ink-muted border-b border-line">
                <tr>{["Status", "Title", "Topics", "Acceptance", "Difficulty"].map((h) => <th key={h} className="py-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id} className="border-b border-line/60 hover:bg-card transition-colors">
                    <td className="py-3 w-24 text-ink-soft">{statusLabel[p.status]}</td>
                    <td><Link className="hover:underline" to={`/problems/${p.slug}`}>{p.title}</Link></td>
                    <td className="text-ink-muted">{p.tags.join(", ")}</td>
                    <td className="text-ink-soft">{p.acceptance === null ? "–" : `${p.acceptance}%`}</td>
                    <td><DifficultyBadge difficulty={p.difficulty} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pager page={page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
          </>
        )}
      </Async>
    </>
  );
}
