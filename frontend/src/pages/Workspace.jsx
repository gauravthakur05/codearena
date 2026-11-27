import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import Button from "../components/ui/Button";
import { DifficultyBadge, VerdictBadge } from "../components/ui/Badge";
import { ErrorState, Loading } from "../components/ui/States";
import { useAuth } from "../lib/AuthContext";
import { api, errorMessage } from "../lib/api";
import { formatMemory, label } from "../lib/format";

const LANGUAGES = {
  CPP: { label: "C++", monaco: "cpp", starter: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n" },
  JAVA: { label: "Java", monaco: "java", starter: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        \n    }\n}\n" },
  JAVASCRIPT: { label: "JavaScript", monaco: "javascript", starter: "const lines = require(\"fs\").readFileSync(0, \"utf8\").split(\"\\n\");\n\n" },
};
const EDITOR_THEMES = { "vs-dark": "Dark", "hc-black": "High contrast", light: "Light" };
const selectClass = "bg-bg border border-line px-2 py-1 text-sm";

const Section = ({ title, children }) => (
  <section className="mb-5">
    <h3 className="text-sm font-medium text-ink-soft mb-1">{title}</h3>
    <div className="text-sm whitespace-pre-wrap">{children}</div>
  </section>
);
const Block = ({ children }) => <pre className="bg-panel border border-line p-3 font-mono text-xs overflow-x-auto whitespace-pre-wrap">{children}</pre>;

export default function Workspace() {
  const { slug } = useParams();
  const [query] = useSearchParams();
  const contestId = query.get("contest") ?? undefined;
  const { user } = useAuth();
  const navigate = useNavigate();
  const editorRef = useRef();
  const pollTimer = useRef();

  const [problem, setProblem] = useState(null);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState("CPP");
  const [drafts, setDrafts] = useState({});
  const [fontSize, setFontSize] = useState(14);
  const [theme, setTheme] = useState("vs-dark");
  const [customInput, setCustomInput] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/problems/${slug}`).then((res) => setProblem(res.data.problem)).catch((err) => setError(errorMessage(err)));
    return () => clearTimeout(pollTimer.current);
  }, [slug]);

  const code = drafts[language] ?? LANGUAGES[language].starter;
  const payload = () => ({ problemSlug: slug, language, code, ...(contestId && { contestId }) });

  function requireLogin() {
    if (!user) navigate("/login", { state: { from: `/problems/${slug}` } });
    return !!user;
  }

  async function run() {
    if (!requireLogin()) return;
    setBusy(true);
    setResult(null);
    try {
      const body = { ...payload(), ...(customInput.trim() && { input: customInput }) };
      const { data } = await api.post("/submissions/run", body);
      setResult({ kind: "run", ...data });
    } catch (err) {
      setResult({ kind: "error", message: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!requireLogin()) return;
    setBusy(true);
    setResult({ kind: "submission", verdict: "PENDING" });
    try {
      const { data } = await api.post("/submissions", payload());
      poll(data.id);
    } catch (err) {
      setResult({ kind: "error", message: errorMessage(err) });
      setBusy(false);
    }
  }

  function poll(id) {
    api.get(`/submissions/${id}`).then(({ data }) => {
      setResult({ kind: "submission", ...data.submission });
      if (["PENDING", "RUNNING"].includes(data.submission.verdict)) pollTimer.current = setTimeout(() => poll(id), 1000);
      else setBusy(false);
    }).catch((err) => { setResult({ kind: "error", message: errorMessage(err) }); setBusy(false); });
  }

  if (error) return <div className="p-6"><ErrorState message={error} /></div>;
  if (!problem) return <Loading label="Loading problem" />;

  return (
    <div className="h-screen flex flex-col">
      <header className="h-12 shrink-0 border-b border-line bg-panel flex items-center px-4 gap-4 text-sm">
        <Link to={contestId ? `/contests/${contestId}` : "/problems"} className="text-ink-soft hover:text-ink">{contestId ? "Contest" : "Problems"}</Link>
        <span className="font-medium">{problem.title}</span>
        <DifficultyBadge difficulty={problem.difficulty} />
        <span className="ml-auto text-xs text-ink-muted">{problem.timeLimitMs} ms · {problem.memoryLimitMb} MB</span>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0">
        <div className="overflow-y-auto p-5 border-r border-line">
          <Section title="Description">{problem.description}</Section>
          <Section title="Input">{problem.inputFormat}</Section>
          <Section title="Output">{problem.outputFormat}</Section>
          <Section title="Constraints"><Block>{problem.constraints}</Block></Section>
          <Section title="Sample input"><Block>{problem.sampleInput}</Block></Section>
          <Section title="Sample output"><Block>{problem.sampleOutput}</Block></Section>
          {problem.explanation && <Section title="Explanation">{problem.explanation}</Section>}
          <div className="flex flex-wrap gap-2 text-xs text-ink-muted">{problem.tags.map((t) => <span key={t} className="border border-line px-2 py-0.5">{t}</span>)}</div>
        </div>

        <div className="flex flex-col min-h-0">
          <div className="h-11 shrink-0 flex items-center gap-2 px-3 border-b border-line">
            <select aria-label="Language" className={selectClass} value={language} onChange={(e) => setLanguage(e.target.value)}>
              {problem.languages.map((l) => <option key={l} value={l}>{LANGUAGES[l].label}</option>)}
            </select>
            <select aria-label="Editor theme" className={selectClass} value={theme} onChange={(e) => setTheme(e.target.value)}>
              {Object.entries(EDITOR_THEMES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
            <select aria-label="Font size" className={selectClass} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))}>
              {[12, 14, 16, 18, 20].map((s) => <option key={s} value={s}>{s}px</option>)}
            </select>
            <Button variant="ghost" className="py-1" onClick={() => editorRef.current?.getAction("editor.action.formatDocument")?.run()}>Format</Button>
            <div className="ml-auto flex gap-2">
              <Button onClick={run} disabled={busy}>Run</Button>
              <Button variant="primary" onClick={submit} disabled={busy}>Submit</Button>
            </div>
          </div>
          <div className="flex-1 min-h-0">
            <Editor
              theme={theme}
              language={LANGUAGES[language].monaco}
              value={code}
              onMount={(editor) => { editorRef.current = editor; }}
              onChange={(value) => setDrafts({ ...drafts, [language]: value ?? "" })}
              options={{ fontSize, minimap: { enabled: false }, fontFamily: "Geist Mono, monospace", scrollBeyondLastLine: false, automaticLayout: true, tabSize: 4 }}
            />
          </div>
          <div className="h-60 shrink-0 border-t border-line bg-panel overflow-y-auto p-3 text-sm space-y-3">
            <textarea className="w-full h-14 bg-bg border border-line p-2 font-mono text-xs resize-none" placeholder="Custom input (leave empty to run the sample)" value={customInput} onChange={(e) => setCustomInput(e.target.value)} />
            <Result result={result} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Result({ result }) {
  if (!result) return <p className="text-ink-muted">Run your code or submit it to see results here.</p>;
  if (result.kind === "error") return <p className="text-verdict-bad">{result.message}</p>;

  if (result.kind === "run") {
    const ok = result.status === "OK";
    const matches = result.expected != null && ok && result.stdout.trim() === result.expected.trim();
    return (
      <div className="space-y-2">
        <p>
          <span className={ok ? "" : "text-verdict-bad"}>{ok ? "Finished" : label(result.status)}</span>
          {result.timeMs != null && <span className="text-ink-soft"> · {result.timeMs} ms · {formatMemory(result.memoryKb)}</span>}
          {result.expected != null && ok && <span className={matches ? "text-verdict-ok" : "text-verdict-bad"}> · {matches ? "matches sample" : "differs from sample"}</span>}
        </p>
        {result.stdout && <Block>{result.stdout}</Block>}
        {result.stderr && <Block>{result.stderr}</Block>}
        {result.expected != null && !matches && <div><p className="text-ink-soft mb-1">Expected</p><Block>{result.expected}</Block></div>}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <VerdictBadge verdict={result.verdict} />
      {result.failedCase && <p className="text-ink-soft">Failed on test case {result.failedCase}</p>}
      {result.verdict === "ACCEPTED" && <p className="text-ink-soft">{result.timeMs} ms · {formatMemory(result.memoryKb)}</p>}
      {result.errorOutput && <Block>{result.errorOutput}</Block>}
    </div>
  );
}
