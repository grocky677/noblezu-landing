import { useEffect, useId, useState, type FormEvent } from "react";
import { RouteLink } from "../router";

const SESSION_KEY = "jet_owner_session";
const AUTH_URL = "https://visual-intake-demo.onrender.com/api/dashboard/auth/login";
/** Existing demo desk only. Personal owners are checked by the intake API. */
const DEMO_DIGEST = "374261ef47f4a78adf3ce20c1433c9c9b8c93c33a3a188d303d80c2cc493a2d4";

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

type LoginResponse = {
  ok?: unknown;
  token?: unknown;
  ownerId?: unknown;
  ownerName?: unknown;
  email?: unknown;
};

function storeSession(session: { token?: string; ownerId: string; ownerName?: string; email: string }) {
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      ...(session.token ? { token: session.token } : {}),
      ownerId: session.ownerId,
      ownerName: session.ownerName ?? "",
      email: session.email,
      loggedInAt: Date.now(),
    }),
  );
  window.location.assign("/dashboard/");
}

async function matchesDemoLogin(normalizedEmail: string, password: string) {
  const digest = await window.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("jet-owner-portal-v1:" + normalizedEmail + ":" + password),
  );
  return hex(digest) === DEMO_DIGEST;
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
      const data = JSON.parse(raw) as { email?: unknown; token?: unknown };
      const emailOk = typeof data?.email === "string" && data.email.trim();
      const tokenOk = typeof data?.token === "string" && data.token;
      if (emailOk || tokenOk) {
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
    const submittedEmail = email.trim();
    const normalizedEmail = submittedEmail.toLowerCase();
    try {
      const response = await fetch(AUTH_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: submittedEmail, password }),
      });

      if (response.status === 200) {
        const data = (await response.json()) as LoginResponse;
        if (
          data?.ok === true &&
          typeof data.token === "string" &&
          data.token &&
          typeof data.ownerId === "string" &&
          data.ownerId.trim()
        ) {
          const ownerEmail = typeof data.email === "string" && data.email.trim() ? data.email.trim() : submittedEmail;
          const ownerName = typeof data.ownerName === "string" ? data.ownerName : "";
          storeSession({
            token: data.token,
            ownerId: data.ownerId.trim(),
            ownerName,
            email: ownerEmail,
          });
          return;
        }
        setError("Invalid email or password.");
        setBusy(false);
        return;
      }

      // 401 rejects a personal account. 404 means the auth route is not deployed yet.
      // Both leave the existing demo desk as the only local check.
      if ((response.status === 401 || response.status === 404) && (await matchesDemoLogin(normalizedEmail, password))) {
        storeSession({ ownerId: "demo", email: normalizedEmail });
        return;
      }

      setError("Invalid email or password.");
      setBusy(false);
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
