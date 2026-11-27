import { useState } from "react";
import { Async, PageHeader, Pager } from "../components/ui/Page";
import { useAuth } from "../lib/AuthContext";
import { useFetch } from "../lib/useFetch";

export default function Leaderboard() {
  const { user } = useAuth();
  const [sort, setSort] = useState("points");
  const [page, setPage] = useState(1);
  const board = useFetch("/leaderboard", { sort, page });

  return (
    <>
      <PageHeader title="Leaderboard" action={
        <select className="bg-panel border border-line px-2 py-1 text-sm" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="points">Sort by points</option><option value="solved">Sort by problems solved</option><option value="contest">Sort by contest score</option>
        </select>
      } />
      <Async state={board}>
        {(data) => (
          <>
            <table className="w-full text-sm">
              <thead className="text-left text-ink-muted border-b border-line">
                <tr>{["Rank", "User", "Solved", "Points", "Contest", "Streak"].map((h) => <th key={h} className="py-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.username} className={`border-b border-line/60 ${row.username === user?.username ? "bg-card" : ""}`}>
                    <td className="py-3 text-ink-soft tabular-nums">{row.rank}</td>
                    <td>{row.username}</td><td>{row.problemsSolved}</td><td>{row.totalPoints}</td><td>{row.contestScore}</td><td>{row.streak}d</td>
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
