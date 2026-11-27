import { useEffect, useState } from "react";
import Button from "../components/ui/Button";
import { Field, inputClass } from "../components/ui/Field";
import { Async, PageHeader, Stat } from "../components/ui/Page";
import { useAuth } from "../lib/AuthContext";
import { api, errorMessage } from "../lib/api";
import { useFetch } from "../lib/useFetch";

export default function Profile() {
  const { user, setUser } = useAuth();
  const stats = useFetch("/me/stats");
  const [form, setForm] = useState({ username: "", avatarUrl: "" });
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (user) setForm({ username: user.username, avatarUrl: user.avatarUrl ?? "" }); }, [user]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const { data } = await api.patch("/me/profile", { username: form.username, avatarUrl: form.avatarUrl || null });
      setUser((u) => ({ ...u, ...data.user }));
      setMessage({ ok: true, text: "Profile saved." });
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Profile" subtitle={user?.email} />
      <div className="grid lg:grid-cols-[320px_1fr] gap-8">
        <form onSubmit={save} className="space-y-4">
          <div className="flex items-center gap-3">
            {form.avatarUrl
              ? <img src={form.avatarUrl} alt="" className="size-14 object-cover border border-line" />
              : <div className="size-14 bg-raised border border-line grid place-items-center text-lg">{user?.username?.[0]?.toUpperCase()}</div>}
            <div className="text-sm"><p className="font-medium">{user?.username}</p><p className="text-ink-muted">{user?.role === "ADMIN" ? "Administrator" : "Member"}</p></div>
          </div>
          <Field label="Username"><input className={inputClass} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></Field>
          <Field label="Profile picture URL" hint="Link to an image, or leave empty"><input className={inputClass} value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })} /></Field>
          {message && <p className={`text-sm ${message.ok ? "text-verdict-ok" : "text-verdict-bad"}`}>{message.text}</p>}
          <Button variant="primary" loading={saving}>Save changes</Button>
        </form>

        <Async state={stats}>
          {(d) => (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Stat label="Solved" value={d.solved} />
                <Stat label="Points" value={d.points} />
                <Stat label="Rank" value={d.rank ? `#${d.rank}` : "–"} />
                <Stat label="Streak" value={`${d.streak}d`} />
              </div>
              <div className="border border-line bg-card p-4 text-sm space-y-2">
                {[["Easy", d.breakdown.EASY], ["Medium", d.breakdown.MEDIUM], ["Hard", d.breakdown.HARD]].map(([name, count]) => (
                  <div key={name} className="flex items-center gap-3">
                    <span className="w-16 text-ink-soft">{name}</span>
                    <div className="flex-1 h-1.5 bg-raised"><div className="h-full bg-accent" style={{ width: `${d.solved ? (count / d.solved) * 100 : 0}%` }} /></div>
                    <span className="w-6 text-right tabular-nums">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Async>
      </div>
    </>
  );
}
