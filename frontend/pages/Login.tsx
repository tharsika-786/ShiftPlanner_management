import { FormEvent, useState } from "react";
import { Navigate } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { useAuth } from "../auth";
import { errMsg } from "../api";

export default function Login() {
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "setup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("manager@shiftplanner.com");
  const [password, setPassword] = useState("Manager@123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login" onSubmit={submit}>
        <div className="brand big"><CalendarDays size={28} /> ShiftPlanner</div>
        <p className="muted">{mode === "login" ? "Sign in to view your roster and swap shifts." : "Create the first manager account (only works on an empty database)."}</p>
        {mode === "setup" && (
          <label>Name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
        )}
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <div className="alert error">{error}</div>}
        <button className="btn primary" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create manager"}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "setup" : "login"); setError(""); }}>
          {mode === "login" ? "First time? Set up a manager account" : "Back to sign in"}
        </button>
        {mode === "login" && (
          <div className="hint">
            Demo (after <code>npm run seed</code>):<br />
            manager@shiftplanner.com / Manager@123<br />
            alice@shiftplanner.com / Employee@123
          </div>
        )}
      </form>
    </div>
  );
}
