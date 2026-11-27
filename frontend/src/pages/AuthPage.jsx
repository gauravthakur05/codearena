import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { Field, inputClass } from "../components/ui/Field";
import { useAuth } from "../lib/AuthContext";
import { errorMessage } from "../lib/api";

export default function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const body = isLogin ? { email: form.email, password: form.password } : form;
      await authenticate(isLogin ? "login" : "register", body);
      navigate(location.state?.from ?? "/dashboard");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 pt-8">
      <h1 className="text-xl font-semibold">{isLogin ? "Log in to CodeArena" : "Create your account"}</h1>
      {!isLogin && (
        <Field label="Username" hint="3–24 characters: letters, numbers, underscores">
          <input className={inputClass} value={form.username} onChange={update("username")} required />
        </Field>
      )}
      <Field label="Email"><input className={inputClass} type="email" value={form.email} onChange={update("email")} required /></Field>
      <Field label="Password" hint={isLogin ? undefined : "At least 8 characters"}>
        <input className={inputClass} type="password" value={form.password} onChange={update("password")} required />
      </Field>
      {error && <p className="text-sm text-verdict-bad">{error}</p>}
      <Button variant="primary" className="w-full" loading={loading}>{isLogin ? "Log in" : "Create account"}</Button>
      <p className="text-sm text-ink-soft">
        {isLogin ? "New here? " : "Already registered? "}
        <Link className="text-ink underline" to={isLogin ? "/register" : "/login"}>{isLogin ? "Create an account" : "Log in"}</Link>
      </p>
    </form>
  );
}
