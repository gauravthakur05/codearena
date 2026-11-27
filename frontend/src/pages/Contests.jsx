import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Button from "../components/ui/Button";
import { DifficultyBadge } from "../components/ui/Badge";
import { Async, PageHeader } from "../components/ui/Page";
import { EmptyState } from "../components/ui/States";
import { useAuth } from "../lib/AuthContext";
import { api, errorMessage } from "../lib/api";
import { formatDate, label } from "../lib/format";
import { useFetch } from "../lib/useFetch";

const phaseTone = { LIVE: "text-verdict-ok", UPCOMING: "text-verdict-warn", ENDED: "text-ink-muted" };

export function ContestList() {
  const contests = useFetch("/contests");
  return (
    <>
      <PageHeader title="Contests" />
      <Async state={contests}>
        {({ items }) => items.length === 0 ? (
          <EmptyState title="No contests yet" hint="An admin has not scheduled any contests." />
        ) : (
          <div className="divide-y divide-line/60 border-y border-line/60">
            {items.map((c) => (
              <Link key={c.id} to={`/contests/${c.id}`} className="flex items-center justify-between gap-4 py-4 hover:bg-card px-2 transition-colors">
                <div>
                  <p className="font-medium">{c.title}</p>
                  <p className="text-sm text-ink-muted">{formatDate(c.startsAt)} – {formatDate(c.endsAt)}</p>
                </div>
                <div className="text-sm text-right">
                  <p className={phaseTone[c.phase]}>{label(c.phase)}</p>
                  <p className="text-ink-muted">{c._count.problems} problems · {c._count.participants} joined</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Async>
    </>
  );
}

export function ContestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const contest = useFetch(`/contests/${id}`);
  const [error, setError] = useState("");

  async function join() {
    if (!user) return navigate("/login", { state: { from: `/contests/${id}` } });
    try {
      await api.post(`/contests/${id}/join`);
      contest.reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Async state={contest}>
      {({ contest: c, standings }) => (
        <>
          <PageHeader
            title={c.title}
            subtitle={`${formatDate(c.startsAt)} – ${formatDate(c.endsAt)} · ${label(c.phase)}`}
            action={c.phase !== "ENDED" && !c.joined && <Button variant="primary" onClick={join}>Join contest</Button>}
          />
          {error && <p className="text-sm text-verdict-bad mb-4">{error}</p>}
          <div className="grid lg:grid-cols-2 gap-8">
            <section>
              <h2 className="text-sm font-medium text-ink-soft mb-2">Problems</h2>
              {c.phase === "UPCOMING" ? <p className="text-sm text-ink-muted">Problems are revealed when the contest starts.</p> : (
                <div className="divide-y divide-line/60 text-sm border-y border-line/60">
                  {c.problems.map((p) => (
                    <Link key={p.slug} to={c.joined && c.phase === "LIVE" ? `/problems/${p.slug}?contest=${c.id}` : `/problems/${p.slug}`} className="flex items-center justify-between py-3 hover:text-accent">
                      <span>{p.title}</span>
                      <span className="flex items-center gap-4"><DifficultyBadge difficulty={p.difficulty} /><span className="text-ink-soft w-16 text-right">{p.points} pts</span></span>
                    </Link>
                  ))}
                </div>
              )}
              {c.phase === "LIVE" && !c.joined && <p className="text-xs text-ink-muted mt-2">Join the contest to have your submissions count.</p>}
            </section>
            <section>
              <h2 className="text-sm font-medium text-ink-soft mb-2">Standings</h2>
              {standings.length === 0 ? <p className="text-sm text-ink-muted">Nobody has joined yet.</p> : (
                <table className="w-full text-sm">
                  <thead className="text-left text-ink-muted border-b border-line"><tr>{["#", "User", "Score", "Penalty"].map((h) => <th key={h} className="py-2 font-normal">{h}</th>)}</tr></thead>
                  <tbody>{standings.map((s) => (
                    <tr key={s.username} className="border-b border-line/60"><td className="py-2 text-ink-soft">{s.rank}</td><td>{s.username}</td><td>{s.score}</td><td className="text-ink-soft">{s.penaltyMin} min</td></tr>
                  ))}</tbody>
                </table>
              )}
            </section>
          </div>
        </>
      )}
    </Async>
  );
}
