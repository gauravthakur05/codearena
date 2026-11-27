import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import { Field, inputClass } from "../../components/ui/Field";
import { PageHeader } from "../../components/ui/Page";
import { ErrorState, Loading } from "../../components/ui/States";
import { api, errorMessage } from "../../lib/api";

const LANGUAGE_OPTIONS = [["CPP", "C++"], ["JAVA", "Java"], ["JAVASCRIPT", "JavaScript"]];
const empty = {
  slug: "", title: "", difficulty: "EASY", description: "", inputFormat: "", outputFormat: "", constraints: "",
  sampleInput: "", sampleOutput: "", explanation: "", timeLimitMs: 2000, memoryLimitMb: 256, points: 10,
  languages: ["CPP", "JAVA", "JAVASCRIPT"], isPublished: true, tags: "",
  testCases: [{ input: "", expectedOutput: "", isHidden: false }],
};

export default function ProblemForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(id ? null : empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get(`/admin/problems/${id}`)
      .then(({ data }) => setForm({ ...data.problem, explanation: data.problem.explanation ?? "", tags: data.problem.tags.join(", ") }))
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  if (error && !form) return <ErrorState message={error} />;
  if (!form) return <Loading />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const setNumber = (field) => (e) => setForm({ ...form, [field]: Number(e.target.value) });
  const updateCase = (index, patch) => setForm({ ...form, testCases: form.testCases.map((t, i) => (i === index ? { ...t, ...patch } : t)) });
  const toggleLanguage = (lang) => setForm({ ...form, languages: form.languages.includes(lang) ? form.languages.filter((l) => l !== lang) : [...form.languages, lang] });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = {
      slug: form.slug, title: form.title, difficulty: form.difficulty, description: form.description,
      inputFormat: form.inputFormat, outputFormat: form.outputFormat, constraints: form.constraints,
      sampleInput: form.sampleInput, sampleOutput: form.sampleOutput, explanation: form.explanation || null,
      timeLimitMs: form.timeLimitMs, memoryLimitMb: form.memoryLimitMb, points: form.points,
      languages: form.languages, isPublished: form.isPublished,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      testCases: form.testCases.map(({ input, expectedOutput, isHidden }) => ({ input, expectedOutput, isHidden })),
    };
    try {
      if (id) await api.put(`/admin/problems/${id}`, body);
      else await api.post("/admin/problems", body);
      navigate("/admin/problems");
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  const text = (field, label, rows = 3, hint) => (
    <Field label={label} hint={hint}><textarea rows={rows} className={`${inputClass} font-mono`} value={form[field]} onChange={set(field)} required={field !== "explanation"} /></Field>
  );

  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <PageHeader title={id ? "Edit problem" : "New problem"} />
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Title"><input className={inputClass} value={form.title} onChange={set("title")} required /></Field>
        <Field label="Slug" hint="Used in the URL, e.g. two-sum"><input className={inputClass} value={form.slug} onChange={set("slug")} required /></Field>
        <Field label="Difficulty">
          <select className={inputClass} value={form.difficulty} onChange={set("difficulty")}><option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option></select>
        </Field>
        <Field label="Tags" hint="Comma separated"><input className={inputClass} value={form.tags} onChange={set("tags")} /></Field>
        <Field label="Time limit (ms)"><input type="number" className={inputClass} value={form.timeLimitMs} onChange={setNumber("timeLimitMs")} /></Field>
        <Field label="Memory limit (MB)"><input type="number" className={inputClass} value={form.memoryLimitMb} onChange={setNumber("memoryLimitMb")} /></Field>
        <Field label="Points"><input type="number" className={inputClass} value={form.points} onChange={setNumber("points")} /></Field>
        <Field label="Languages">
          <div className="flex gap-4 pt-2 text-sm">{LANGUAGE_OPTIONS.map(([value, name]) => (
            <label key={value} className="flex items-center gap-1.5"><input type="checkbox" checked={form.languages.includes(value)} onChange={() => toggleLanguage(value)} />{name}</label>
          ))}</div>
        </Field>
      </div>
      {text("description", "Description", 5)}
      {text("inputFormat", "Input format")}
      {text("outputFormat", "Output format")}
      {text("constraints", "Constraints")}
      <div className="grid sm:grid-cols-2 gap-4">{text("sampleInput", "Sample input")}{text("sampleOutput", "Sample output")}</div>
      {text("explanation", "Explanation (optional)")}

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-soft">Test cases</h2>
        {form.testCases.map((t, i) => (
          <div key={i} className="border border-line bg-card p-3 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-soft">Case {i + 1}</span>
              <span className="flex items-center gap-4">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={t.isHidden} onChange={(e) => updateCase(i, { isHidden: e.target.checked })} />Hidden</label>
                {form.testCases.length > 1 && <button type="button" className="text-verdict-bad" onClick={() => setForm({ ...form, testCases: form.testCases.filter((_, j) => j !== i) })}>Remove</button>}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              <textarea rows={3} placeholder="Input" className={`${inputClass} font-mono`} value={t.input} onChange={(e) => updateCase(i, { input: e.target.value })} />
              <textarea rows={3} placeholder="Expected output" className={`${inputClass} font-mono`} value={t.expectedOutput} onChange={(e) => updateCase(i, { expectedOutput: e.target.value })} />
            </div>
          </div>
        ))}
        <Button type="button" onClick={() => setForm({ ...form, testCases: [...form.testCases, { input: "", expectedOutput: "", isHidden: true }] })}>Add test case</Button>
      </section>

      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />Published</label>
      {error && <p className="text-sm text-verdict-bad">{error}</p>}
      <div className="flex gap-3"><Button variant="primary" loading={saving}>Save problem</Button><Button type="button" variant="ghost" onClick={() => navigate("/admin/problems")}>Cancel</Button></div>
    </form>
  );
}
