/**
 * Owner sign-in state for the marketing site and the dashboard.
 * The session cookie is httpOnly. This module keeps only the CSRF token and
 * the display profile in memory. It never writes a token to localStorage.
 *
 * VITE_API_SAME_ORIGIN=true talks to /api on this origin (a reverse proxy).
 * Otherwise requests go to VITE_API_BASE, or the production API host.
 */

export type OwnerMemory = {
  ownerId: string;
  ownerName: string;
  email: string;
  csrfToken: string;
};

const PRODUCTION_API = "https://visual-intake-demo.onrender.com";

let memory: OwnerMemory | null = null;

export function apiOrigin(): string {
  const env = import.meta.env;
  if (env?.VITE_API_SAME_ORIGIN === "true") return "";
  const configured = typeof env?.VITE_API_BASE === "string" ? env.VITE_API_BASE.trim() : "";
  return (configured || PRODUCTION_API).replace(/\/$/, "");
}

export function ownerApi(path: string): string {
  return `${apiOrigin()}${path}`;
}

export function readOwnerMemory(): OwnerMemory | null {
  return memory;
}

export function ownerCsrf(): string {
  return memory?.csrfToken || "";
}

export function clearOwnerMemory(): void {
  memory = null;
}

function remember(next: OwnerMemory): void {
  memory = next;
  try {
    localStorage.removeItem("jet_owner_session");
  } catch {
    /* private mode, or a test runtime without storage */
  }
}

function profileFrom(data: unknown, fallbackEmail = ""): OwnerMemory | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  if (record.ok !== true || typeof record.ownerId !== "string" || !record.ownerId.trim()) return null;
  const email = typeof record.email === "string" && record.email.trim() ? record.email.trim() : fallbackEmail.trim();
  return {
    ownerId: record.ownerId.trim(),
    ownerName: typeof record.ownerName === "string" ? record.ownerName : "",
    email,
    csrfToken: typeof record.csrfToken === "string" ? record.csrfToken : "",
  };
}

export async function submitOwnerLogin(
  email: string,
  password: string,
  assign: (href: string) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const response = await fetchImpl(ownerApi("/api/dashboard/auth/login"), {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Jet-Session": "cookie",
    },
    body: JSON.stringify({ email, password }),
  });
  if (response.status !== 200) return false;
  const next = profileFrom(await response.json().catch(() => null), email);
  if (!next) return false;
  remember(next);
  assign("/dashboard/");
  return true;
}

export async function loadOwnerSession(fetchImpl: typeof fetch = fetch): Promise<OwnerMemory | null> {
  const response = await fetchImpl(ownerApi("/api/dashboard/auth/me"), {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) {
    memory = null;
    return null;
  }
  const next = profileFrom(await response.json().catch(() => null));
  if (!next) {
    memory = null;
    return null;
  }
  remember(next);
  return next;
}

export async function bootOwnerDashboard(
  replace: (href: string) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<OwnerMemory | null> {
  const session = await loadOwnerSession(fetchImpl);
  if (!session) {
    replace("/login");
    return null;
  }
  return session;
}

export async function signOutOwner(assign: (href: string) => void, fetchImpl: typeof fetch = fetch): Promise<void> {
  const csrf = ownerCsrf();
  try {
    await fetchImpl(ownerApi("/api/dashboard/auth/logout"), {
      method: "POST",
      credentials: "include",
      headers: csrf ? { "X-Jet-CSRF": csrf } : {},
    });
  } catch {
    /* leave the page even when the network fails */
  }
  memory = null;
  try {
    localStorage.removeItem("jet_owner_session");
  } catch {
    /* private mode */
  }
  assign("/login");
}

/** Test helper: seed the in-memory owner profile the way a successful sign-in does. */
export function rememberOwnerForTests(next: OwnerMemory): void {
  memory = next;
}
