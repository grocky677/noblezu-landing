import { useEffect, useId, useState, type FormEvent } from "react";
import { RouteLink } from "../router";

const SESSION_KEY = "jet_owner_session";
const OWNER_DIGEST = "374261ef47f4a78adf3ce20c1433c9c9b8c93c33a3a188d303d80c2cc493a2d4";

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function Login() {
  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as { email?: unknown };
      if (typeof data?.email === "string" && data.email.trim()) {
        window.location.replace("/dashboard/");
      }
    } catch {
      /* stay on the sign-in form */
    }
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const digest = await window.crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode("jet-owner-portal-v1:" + normalizedEmail + ":" + password),
      );
      if (hex(digest) !== OWNER_DIGEST) {
        setError("Invalid email or password.");
        setBusy(false);
        return;
      }
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ email: normalizedEmail, loggedInAt: Date.now() }),
      );
      window.location.assign("/dashboard/");
    } catch {
      setError("Invalid email or password.");
      setBusy(false);
    }
  }

  return (
    <article className="owner-login" data-testid="owner-login">
      <div className="owner-login-card">
        <p className="eyebrow">Jet</p>
        <h1>Business Owner Sign In</h1>
        <p className="lede">The owner dashboard for calls, quotes, and follow-up.</p>
        <form onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor={emailId}>Email</label>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor={passwordId}>Password</label>
            <input
              id={passwordId}
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          {error ? (
            <p className="owner-login-error" id={errorId} role="alert">
              {error}
            </p>
          ) : null}
          <button className="btn btn-dark owner-login-submit" type="submit" disabled={busy} aria-describedby={error ? errorId : undefined}>
            {busy ? "Signing in…" : "Sign In"}
          </button>
        </form>
        <RouteLink className="owner-login-back" href="/">
          Back to Jet
        </RouteLink>
      </div>
    </article>
  );
}
