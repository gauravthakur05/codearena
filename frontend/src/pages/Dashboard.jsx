import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DifficultyBadge, VerdictBadge } from "../components/ui/Badge";
import { Async, PageHeader, Stat } from "../components/ui/Page";
import { EmptyState } from "../components/ui/States";
import { useFetch } from "../lib/useFetch";
import { formatDate } from "../lib/format";

const ProblemLink = ({ problem }) => (
  <Link to={`/problems/${problem.slug}`} className="flex items-center justify-between py-2 hover:text-accent">
    <span>{problem.title}</span>
    <DifficultyBadge difficulty={problem.difficulty} />
  </Link>
);

function Panel({ title, children }) {
  return (
    <section className="border border-line bg-card p-4">
      <h2 className="text-sm font-medium text-ink-soft mb-3">{title}</h2>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const stats = useFetch("/me/stats");
  return (
    <>
      <PageHeader title="Dashboard" />
      <Async state={stats}>
        {(d) => (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat label="Solved" value={d.solved} hint={`${d.breakdown.EASY} easy · ${d.breakdown.MEDIUM} medium · ${d.breakdown.HARD} hard`} />
              <Stat label="Streak" value={`${d.streak}d`} />
              <Stat label="Global rank" value={d.rank ? `#${d.rank}` : "–"} hint={`${d.points} points`} />
              <Stat label="Acceptance" value={d.totalSubmissions ? `${Math.round((d.acceptedSubmissions / d.totalSubmissions) * 100)}%` : "–"} hint={`${d.totalSubmissions} submissions`} />
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <Panel title="Last 7 days">
                <div className="h-48">
                  <ResponsiveContainer>
                    <BarChart data={d.activity}>
                      <CartesianGrid stroke="#383838" vertical={false} />
                      <XAxis dataKey="day" stroke="#737373" tickLine={false} fontSize={12} />
                      <YAxis stroke="#737373" tickLine={false} axisLine={false} allowDecimals={false} fontSize={12} width={24} />
                      <Tooltip cursor={{ fill: "#303030" }} contentStyle={{ background: "#262626", border: "1px solid #383838", fontSize: 12 }} />
                      <Bar dataKey="submissions" name="Submissions" fill="#737373" />
                      <Bar dataKey="accepted" name="Accepted" fill="#8FB996" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              <Panel title="Recent submissions">
                {d.recent.length === 0 ? <p className="text-sm text-ink-muted">Nothing yet. Submit a solution to see it here.</p> : (
                  <ul className="divide-y divide-line/60 text-sm">
                    {d.recent.map((s) => (
                      <li key={s.id} className="py-2 flex items-center justify-between gap-3">
                        <Link to={`/problems/${s.problem.slug}`} className="hover:text-accent truncate">{s.problem.title}</Link>
                        <span className="flex items-center gap-4 shrink-0"><VerdictBadge verdict={s.verdict} /><span className="text-ink-muted hidden sm:inline">{formatDate(s.createdAt)}</span></span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <Panel title="Recommended for you">
                {d.recommended.length === 0 ? <p className="text-sm text-ink-muted">You have tried everything at this level.</p> : (
                  <div className="divide-y divide-line/60 text-sm">{d.recommended.map((p) => <ProblemLink key={p.slug} problem={p} />)}</div>
                )}
              </Panel>

              <Panel title="Keep going">
                {d.attempted.length === 0 ? <p className="text-sm text-ink-muted">Problems you attempted but have not solved will appear here.</p> : (
                  <div className="divide-y divide-line/60 text-sm">{d.attempted.map((a) => <ProblemLink key={a.problem.slug} problem={a.problem} />)}</div>
                )}
              </Panel>
            </div>
            {d.totalSubmissions === 0 && <EmptyState title="Start with an easy problem" hint="Your stats fill in as you solve problems." action={<Link className="underline text-sm" to="/problems">Browse problems</Link>} />}
          </div>
        )}
      </Async>
    </>
  );
}
