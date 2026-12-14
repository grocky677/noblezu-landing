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

/**
 * First-party API host for the owner dashboard and sign-in. It shares the
 * calljetai.com site, so the session cookie is not a third-party cookie and
 * Safari / blocked-cookie browsers keep it.
 */
const PRODUCTION_API = "https://api.calljetai.com";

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

const DASHBOARD_VIEWS = new Set([
  "overview",
  "reviews",
  "recordings",
  "bookings",
  "appointments",
  "clients",
  "messages",
  "calendar",
  "agent",
  "settings",
  "settings/email",
  "settings/hours",
  "settings/followups",
]);

/**
 * Owner alert emails use `/dashboard#/bookings?request=<id>`.
 * Only that kind of hash is copied through sign-in. Anything else is dropped.
 */
export function safeDashboardHash(hash: string): string {
  if (!hash.startsWith("#/") || hash.length > 180) return "";
  const body = hash.slice(2);
  const question = body.indexOf("?");
  const path = question === -1 ? body : body.slice(0, question);
  const query = question === -1 ? "" : body.slice(question + 1);
  if (!DASHBOARD_VIEWS.has(path) || query.includes("#")) return "";
  if (!query) return `#/${path}`;
  const params = new URLSearchParams(query);
  const request = params.get("request") || "";
  if (request && /^[\w.-]{1,80}$/.test(request)) return `#/${path}?request=${encodeURIComponent(request)}`;
  return `#/${path}`;
}

function pageHash(): string {
  if (typeof window === "undefined") return "";
  return window.location?.hash || "";
}

/** Login URL, keeping a dashboard deep link in the hash so sign-in can return to it. */
export function loginHref(): string {
  const hash = safeDashboardHash(pageHash());
  return hash ? `/login${hash}` : "/login";
}

/** Dashboard URL after sign-in. A safe hash on the current page is kept. */
export function dashboardHref(): string {
  const hash = safeDashboardHash(pageHash());
  return hash ? `/dashboard/${hash}` : "/dashboard/";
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
): Promise<boolean | "cookie-blocked"> {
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
  // Confirm the browser kept the session cookie before leaving this page. If it
  // was dropped, the dashboard would send the owner straight back here: a loop.
  const kept = await fetchImpl(ownerApi("/api/dashboard/auth/me"), {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  }).catch(() => null);
  if (!kept || !kept.ok) {
    memory = null;
    return "cookie-blocked";
  }
  assign(dashboardHref());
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
    replace(loginHref());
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
