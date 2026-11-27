import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Async, PageHeader, Stat } from "../../components/ui/Page";
import { label } from "../../lib/format";
import { useFetch } from "../../lib/useFetch";

export default function Overview() {
  const stats = useFetch("/admin/stats");
  return (
    <>
      <PageHeader title="Platform overview" />
      <Async state={stats}>
        {(d) => (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat label="Users" value={d.users} />
              <Stat label="Problems" value={d.problems} />
              <Stat label="Submissions" value={d.submissions} hint={`${d.submissionsToday} in the last 24h`} />
              <Stat label="Queue" value={d.queue.waiting + d.queue.active} hint={`${d.queue.active} running · ${d.queue.failed} failed`} />
            </div>
            <section className="border border-line bg-card p-4">
              <h2 className="text-sm font-medium text-ink-soft mb-3">Submissions by verdict</h2>
              <div className="h-56">
                <ResponsiveContainer>
                  <BarChart data={d.verdicts.map((v) => ({ name: label(v.verdict), count: v.count }))}>
                    <CartesianGrid stroke="#383838" vertical={false} />
                    <XAxis dataKey="name" stroke="#737373" tickLine={false} fontSize={11} interval={0} />
                    <YAxis stroke="#737373" tickLine={false} axisLine={false} allowDecimals={false} fontSize={12} width={28} />
                    <Tooltip cursor={{ fill: "#303030" }} contentStyle={{ background: "#262626", border: "1px solid #383838", fontSize: 12 }} />
                    <Bar dataKey="count" fill="#A3A3A3" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        )}
      </Async>
    </>
  );
}
