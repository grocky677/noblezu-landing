import { useEffect, useId, useState, type FormEvent } from "react";
import { AUTH_LOGIN_URL } from "../ownerApi";
import { RouteLink } from "../router";

export const SESSION_KEY = "jet_owner_session";
const AUTH_URL = AUTH_LOGIN_URL;
const INVALID = "Invalid email or password.";
const UNAVAILABLE = "Sign-in is unavailable, try again.";

type LoginResponse = {
  ok?: unknown;
  token?: unknown;
  ownerId?: unknown;
  ownerName?: unknown;
  email?: unknown;
};

export function hasOwnerSession(raw: string | null) {
  if (!raw) return false;
  try {
    const data = JSON.parse(raw) as { token?: unknown; ownerId?: unknown };
    const token = typeof data?.token === "string" ? data.token.trim() : "";
    const ownerId = typeof data?.ownerId === "string" ? data.ownerId.trim() : "";
    return Boolean(token) && Boolean(ownerId) && ownerId.toLowerCase() !== "demo";
  } catch {
    return false;
  }
}

export async function signInOwner(
  email: string,
  password: string,
  deps: { fetch?: typeof fetch; assign?: (href: string) => void; now?: () => number } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  const fetchImpl = deps.fetch ?? fetch;
  const assign = deps.assign ?? ((href: string) => window.location.assign(href));
  const now = deps.now ?? Date.now;
  const submittedEmail = email.trim();
  try {
    const response = await fetchImpl(AUTH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: submittedEmail, password }),
    });

    if (response.status >= 500) return { ok: false, error: UNAVAILABLE };
    if (response.status !== 200) return { ok: false, error: INVALID };

    const data = (await response.json()) as LoginResponse;
    const ownerId = typeof data.ownerId === "string" ? data.ownerId.trim() : "";
    if (data?.ok !== true || typeof data.token !== "string" || !data.token || !ownerId || ownerId.toLowerCase() === "demo") {
      return { ok: false, error: INVALID };
    }
    const ownerEmail = typeof data.email === "string" && data.email.trim() ? data.email.trim() : submittedEmail;
    const ownerName = typeof data.ownerName === "string" ? data.ownerName : "";
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        token: data.token,
        ownerId,
        ownerName,
        email: ownerEmail,
        loggedInAt: now(),
      }),
    );
    assign("/dashboard/");
    return { ok: true };
  } catch {
    return { ok: false, error: UNAVAILABLE };
  }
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
    if (hasOwnerSession(localStorage.getItem(SESSION_KEY))) {
      window.location.replace("/dashboard/");
    }
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const result = await signInOwner(email, password);
    if (!result.ok) {
      setError(result.error);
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
