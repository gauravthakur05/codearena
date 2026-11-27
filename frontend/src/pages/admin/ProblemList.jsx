import { Link } from "react-router-dom";
import { DifficultyBadge } from "../../components/ui/Badge";
import { Async, PageHeader } from "../../components/ui/Page";
import { api } from "../../lib/api";
import { useFetch } from "../../lib/useFetch";

export default function ProblemList() {
  const list = useFetch("/admin/problems");

  async function remove(problem) {
    if (!window.confirm(`Delete "${problem.title}" and all of its submissions?`)) return;
    await api.delete(`/admin/problems/${problem.id}`);
    list.reload();
  }

  return (
    <>
      <PageHeader title="Problems" action={<Link to="/admin/problems/new" className="bg-accent text-bg px-3.5 py-2 text-sm font-medium hover:bg-ink transition-colors">New problem</Link>} />
      <Async state={list}>
        {({ items }) => (
          <table className="w-full text-sm">
            <thead className="text-left text-ink-muted border-b border-line"><tr>{["Title", "Difficulty", "Test cases", "Submissions", "Status", ""].map((h) => <th key={h} className="py-2 font-normal">{h}</th>)}</tr></thead>
            <tbody>{items.map((p) => (
              <tr key={p.id} className="border-b border-line/60">
                <td className="py-3">{p.title}</td><td><DifficultyBadge difficulty={p.difficulty} /></td>
                <td>{p._count.testCases}</td><td>{p._count.submissions}</td>
                <td className="text-ink-soft">{p.isPublished ? "Published" : "Draft"}</td>
                <td className="text-right space-x-4">
                  <Link className="text-ink-soft hover:text-ink" to={`/admin/problems/${p.id}`}>Edit</Link>
                  <button className="text-verdict-bad hover:underline" onClick={() => remove(p)}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Async>
    </>
  );
}
