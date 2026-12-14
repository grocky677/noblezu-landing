import { apiOrigin, ownerCsrf } from "./ownerSession";
/**
 * One place for the intake API origin and one fetch helper for owner calls.
 * A later sign-in change can swap the session header here without touching each caller.
 * The public quote page does not send an owner id. The server maps the calling site.
 */

/** Public quote page calls (no owner session). */
export const API_ORIGIN = "https://visual-intake-demo.onrender.com";
/** Owner dashboard and sign-in calls, on the first-party API host. */
export const OWNER_API_ORIGIN = apiOrigin();

export const ESTIMATES_URL = `${OWNER_API_ORIGIN}/api/dashboard/estimates`;
/** The public quote page posts its lead here, outside the owner host. */
export const PUBLIC_ESTIMATES_URL = `${API_ORIGIN}/api/dashboard/estimates`;
export const AUTH_LOGIN_URL = `${OWNER_API_ORIGIN}/api/dashboard/auth/login`;
export const AI_AGENT_URL = `${OWNER_API_ORIGIN}/api/dashboard/ai-agent/chat`;
export const FORM_TOKEN_URL = `${API_ORIGIN}/api/public/form-token`;
export const EXPORT_URL = `${OWNER_API_ORIGIN}/api/dashboard/export`;

export type OwnerFetchInit = RequestInit & {
  /** Session token. Sent as Authorization: Bearer. Never placed in the URL. */
  token?: string;
};

/**
 * Owner calls ride on the httpOnly session cookie. Changes also send the CSRF
 * token kept in memory. No owner token is stored in the browser.
 */
export function ownerFetch(url: string, init: OwnerFetchInit = {}): Promise<Response> {
  const { token: _token, headers, ...rest } = init;
  const next = new Headers(headers);
  const method = (rest.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    const csrf = ownerCsrf();
    if (csrf) next.set("X-Jet-CSRF", csrf);
  }
  return fetch(url, { ...rest, headers: next, credentials: "include" });
}
