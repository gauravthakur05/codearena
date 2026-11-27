import { Link } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";

const points = [
  ["Judged in sandboxes", "Every submission compiles and runs in a throwaway Docker container with no network, capped CPU and memory, and a hard time limit."],
  ["C++, Java and JavaScript", "Write in a Monaco editor, test against the sample or your own input, then submit against hidden test cases."],
  ["Practice and compete", "Work through problems by topic, track your streak, and take part in timed contests with a live scoreboard."],
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <div className="pt-12">
      <p className="text-sm text-ink-muted mb-4 font-mono">codearena</p>
      <h1 className="text-4xl font-semibold tracking-tight max-w-2xl leading-tight">
        Write code. Get a verdict. Get better.
      </h1>
      <p className="mt-5 text-ink-soft max-w-xl">
        An online judge for data structures and algorithms. Pick a problem, write a solution, and see exactly how it behaves against real test data.
      </p>
      <div className="mt-8 flex gap-3">
        <Link to="/problems" className="bg-accent text-bg px-4 py-2 text-sm font-medium hover:bg-ink transition-colors">Browse problems</Link>
        {!user && <Link to="/register" className="border border-line px-4 py-2 text-sm hover:bg-raised transition-colors">Create account</Link>}
      </div>
      <div className="mt-20 grid md:grid-cols-3 gap-px bg-line border border-line">
        {points.map(([title, body]) => (
          <div key={title} className="bg-bg p-6">
            <h2 className="font-medium">{title}</h2>
            <p className="mt-2 text-sm text-ink-soft">{body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
