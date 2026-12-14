import { useId, useState, type FormEvent } from "react";
import { RouteLink } from "../router";
import { submitOwnerLogin } from "../ownerSession";

export function Login() {
  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const ok = await submitOwnerLogin(email.trim(), password, (href) => window.location.assign(href));
      if (ok === "cookie-blocked") {
        setError("Your browser blocked the sign-in cookie. Allow cookies for calljetai.com, or leave private browsing, then try again.");
        setBusy(false);
      } else if (!ok) {
        setError("Invalid email or password.");
        setBusy(false);
      }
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
