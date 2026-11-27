import { useState } from "react";
import { VerdictBadge } from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import { Field, inputClass } from "../../components/ui/Field";
import { Async, PageHeader, Pager } from "../../components/ui/Page";
import { useAuth } from "../../lib/AuthContext";
import { api, errorMessage } from "../../lib/api";
import { formatDate } from "../../lib/format";
import { useFetch } from "../../lib/useFetch";

const Head = ({ cols }) => <thead className="text-left text-ink-muted border-b border-line"><tr>{cols.map((h) => <th key={h} className="py-2 font-normal">{h}</th>)}</tr></thead>;

export function Users() {
  const { user: me } = useAuth();
  const users = useFetch("/admin/users");

  async function changeRole(u, role) { await api.patch(`/admin/users/${u.id}`, { role }); users.reload(); }
  async function remove(u) {
    if (!window.confirm(`Delete ${u.username}? Their submissions are deleted too.`)) return;
    await api.delete(`/admin/users/${u.id}`);
    users.reload();
  }

  return (
    <>
      <PageHeader title="Users" />
      <Async state={users}>
        {({ items }) => (
          <table className="w-full text-sm">
            <Head cols={["Username", "Email", "Role", "Points", "Submissions", "Joined", ""]} />
            <tbody>{items.map((u) => (
              <tr key={u.id} className="border-b border-line/60">
                <td className="py-3">{u.username}</td><td className="text-ink-soft">{u.email}</td>
                <td><select disabled={u.id === me.id} className="bg-panel border border-line px-1 py-0.5" value={u.role} onChange={(e) => changeRole(u, e.target.value)}><option>USER</option><option>ADMIN</option></select></td>
                <td>{u.points}</td><td>{u._count.submissions}</td><td className="text-ink-muted">{formatDate(u.createdAt)}</td>
                <td className="text-right">{u.id !== me.id && <button className="text-verdict-bad hover:underline" onClick={() => remove(u)}>Delete</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Async>
    </>
  );
}

export function AllSubmissions() {
  const [page, setPage] = useState(1);
  const list = useFetch("/admin/submissions", { page });
  return (
    <>
      <PageHeader title="All submissions" />
      <Async state={list}>
        {({ items }) => (
          <>
            <table className="w-full text-sm">
              <Head cols={["User", "Problem", "Verdict", "Language", "Time", "When"]} />
              <tbody>{items.map((s) => (
                <tr key={s.id} className="border-b border-line/60">
                  <td className="py-3">{s.user.username}</td><td>{s.problem.title}</td><td><VerdictBadge verdict={s.verdict} /></td>
                  <td className="text-ink-soft">{s.language}</td><td className="text-ink-soft">{s.timeMs != null ? `${s.timeMs} ms` : "–"}</td><td className="text-ink-muted">{formatDate(s.createdAt)}</td>
                </tr>
              ))}</tbody>
            </table>
            <div className="flex gap-4 text-sm text-ink-soft pt-3">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="disabled:opacity-40 hover:text-ink">Previous</button>
              <span>Page {page}</span>
              <button disabled={items.length < 30} onClick={() => setPage(page + 1)} className="disabled:opacity-40 hover:text-ink">Next</button>
            </div>
          </>
        )}
      </Async>
    </>
  );
}

export function Jobs() {
  const jobs = useFetch("/admin/jobs");
  return (
    <>
      <PageHeader title="Judge jobs" action={<Button onClick={jobs.reload}>Refresh</Button>} />
      <Async state={jobs}>
        {({ counts, jobs: rows }) => (
          <div className="space-y-5">
            <p className="text-sm text-ink-soft">{counts.waiting} waiting · {counts.active} active · {counts.completed} completed · {counts.failed} failed</p>
            {rows.length === 0 ? <p className="text-sm text-ink-muted">The queue is empty.</p> : (
              <table className="w-full text-sm">
                <Head cols={["Job", "Submission", "State", "Queued", "Reason"]} />
                <tbody>{rows.map((j) => (
                  <tr key={j.id} className="border-b border-line/60"><td className="py-3 font-mono text-xs">{j.id}</td><td className="font-mono text-xs">{j.submissionId}</td><td>{j.state}</td><td className="text-ink-muted">{formatDate(j.timestamp)}</td><td className="text-verdict-bad">{j.failedReason ?? ""}</td></tr>
                ))}</tbody>
              </table>
            )}
          </div>
        )}
      </Async>
    </>
  );
}

export function AdminContests() {
  const list = useFetch("/admin/contests");
  const [form, setForm] = useState({ title: "", startsAt: "", endsAt: "", slugs: "" });
  const [error, setError] = useState("");

  async function create(e) {
    e.preventDefault();
    setError("");
    try {
      const problems = form.slugs.split(",").map((s) => s.trim()).filter(Boolean).map((slug, i) => ({ slug, points: 100 * (i + 1) }));
      await api.post("/admin/contests", { title: form.title, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString(), problems });
      setForm({ title: "", startsAt: "", endsAt: "", slugs: "" });
      list.reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }
  async function remove(c) {
    if (!window.confirm(`Delete "${c.title}"?`)) return;
    await api.delete(`/admin/contests/${c.id}`);
    list.reload();
  }
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <>
      <PageHeader title="Contests" />
      <form onSubmit={create} className="grid sm:grid-cols-2 gap-4 max-w-3xl mb-8 border border-line bg-card p-4">
        <Field label="Title"><input className={inputClass} value={form.title} onChange={set("title")} required /></Field>
        <Field label="Problem slugs" hint="Comma separated. Points are 100, 200, 300… in order."><input className={inputClass} value={form.slugs} onChange={set("slugs")} required /></Field>
        <Field label="Starts"><input type="datetime-local" className={inputClass} value={form.startsAt} onChange={set("startsAt")} required /></Field>
        <Field label="Ends"><input type="datetime-local" className={inputClass} value={form.endsAt} onChange={set("endsAt")} required /></Field>
        {error && <p className="sm:col-span-2 text-sm text-verdict-bad">{error}</p>}
        <div className="sm:col-span-2"><Button variant="primary">Create contest</Button></div>
      </form>
      <Async state={list}>
        {({ items }) => (
          <table className="w-full text-sm">
            <Head cols={["Title", "Starts", "Ends", "Problems", "Joined", ""]} />
            <tbody>{items.map((c) => (
              <tr key={c.id} className="border-b border-line/60"><td className="py-3">{c.title}</td><td className="text-ink-soft">{formatDate(c.startsAt)}</td><td className="text-ink-soft">{formatDate(c.endsAt)}</td><td>{c._count.problems}</td><td>{c._count.participants}</td>
                <td className="text-right"><button className="text-verdict-bad hover:underline" onClick={() => remove(c)}>Delete</button></td></tr>
            ))}</tbody>
          </table>
        )}
      </Async>
    </>
  );
}
