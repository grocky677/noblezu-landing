import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { afterEach, test } from "vitest";
import { readOwnerSession } from "../dashboard/src/auth.js";
import { postOwnerAdvisor } from "../dashboard/src/owner/OwnerAgent.jsx";
import {
  bindOwnerIntake,
  deleteSubmission,
  fetchRemoteEstimates,
  patchEstimate,
  publishEstimate,
  type Submission,
} from "../src/liveIntake";
import {
  apiOrigin,
  bootOwnerDashboard,
  clearOwnerMemory,
  loadOwnerSession,
  ownerApi,
  ownerCsrf,
  readOwnerMemory,
  signOutOwner,
  submitOwnerLogin,
} from "../src/ownerSession";

const root = path.resolve(new URL(".", import.meta.url).pathname);
const sessionKey = ["jet", "owner", "session"].join("_");

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
    items,
    clear: () => items.clear(),
  };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fixture: Submission = {
  id: "lead_fixture",
  createdAt: "2026-01-01T00:00:00.000Z",
  status: "pending",
  trade: "HVAC",
  name: "Ada Lovelace",
  phone: "555-0100",
  email: "ada@example.test",
  address: "1 Main",
  equipment: "Furnace",
  issue: "No heat",
  scope: [],
  lines: [{ id: "li_1", label: "Diagnostic", detail: "Safety check", price: 89 }],
  note: "",
  laborRate: 145,
  media: { kind: "none" },
};

afterEach(() => {
  clearOwnerMemory();
});

test("login uses a cookie session and stores no token", async () => {
  const storage = memoryStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true, writable: true });
  storage.setItem(sessionKey, JSON.stringify({ token: "hand-made", ownerId: "demo", email: "old@example.test" }));
  const calls: Array<{ url: string; init: RequestInit }> = [];
  let assigned = "";
  const ok = await submitOwnerLogin(
    "owner@example.test",
    "fixture-password",
    (href) => {
      assigned = href;
    },
    async (url, init) => {
      calls.push({ url: String(url), init: init ?? {} });
      return jsonResponse(200, {
        ok: true,
        ownerId: "fixture-owner",
        ownerName: "Fixture Shop",
        email: "owner@example.test",
        csrfToken: "csrf-fixture",
        token: "should-not-be-stored",
      });
    },
  );
  assert.equal(ok, true);
  assert.equal(assigned, "/dashboard/");
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, ownerApi("/api/dashboard/auth/me"));
  assert.equal(calls[1].init.credentials, "include");
  assert.equal(calls[0].url, ownerApi("/api/dashboard/auth/login"));
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.credentials, "include");
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers["X-Jet-Session"], "cookie");
  assert.equal(headers.Authorization, undefined);
  assert.equal(storage.items.has(sessionKey), false);
  assert.equal(ownerCsrf(), "csrf-fixture");
  assert.equal(readOwnerSession()?.token, "");
  assert.equal(readOwnerSession()?.ownerId, "fixture-owner");

  assigned = "";
  const denied = await submitOwnerLogin("owner@example.test", "nope", (href) => {
    assigned = href;
  }, async () => jsonResponse(401, { error: "Invalid email or password." }));
  assert.equal(denied, false);
  assert.equal(assigned, "");
});

test("dashboard bootstrap follows the server session, not localStorage", async () => {
  const storage = memoryStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true, writable: true });
  storage.setItem(sessionKey, JSON.stringify({ token: "hand-made", ownerId: "demo", email: "old@example.test" }));
  clearOwnerMemory();
  assert.equal(readOwnerSession(), null);

  let replaced = "";
  const signedOut = await bootOwnerDashboard((href) => {
    replaced = href;
  }, async () => jsonResponse(401, { error: "Sign in required." }));
  assert.equal(signedOut, null);
  assert.equal(replaced, "/login");

  replaced = "";
  const signedIn = await bootOwnerDashboard((href) => {
    replaced = href;
  }, async (url, init) => {
    assert.equal(String(url), ownerApi("/api/dashboard/auth/me"));
    assert.equal(init?.credentials, "include");
    return jsonResponse(200, {
      ok: true,
      ownerId: "fixture-owner",
      ownerName: "Fixture Shop",
      email: "owner@example.test",
      csrfToken: "csrf-live",
    });
  });
  assert.equal(replaced, "");
  assert.equal(signedIn?.ownerId, "fixture-owner");
  assert.equal(readOwnerSession()?.ownerId, "fixture-owner");
  assert.equal(readOwnerSession()?.token, "");
  assert.equal(storage.items.has(sessionKey), false);
});

test("sign out calls the server and then leaves", async () => {
  await loadOwnerSession(async () =>
    jsonResponse(200, { ok: true, ownerId: "fixture-owner", email: "owner@example.test", csrfToken: "csrf-live" }),
  );
  const storage = memoryStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true, writable: true });
  storage.setItem(sessionKey, JSON.stringify({ token: "stale" }));
  const calls: Array<{ url: string; init: RequestInit }> = [];
  let assigned = "";
  await signOutOwner((href) => {
    assigned = href;
  }, async (url, init) => {
    calls.push({ url: String(url), init: init ?? {} });
    return jsonResponse(200, { ok: true });
  });
  assert.equal(assigned, "/login");
  assert.equal(calls[0].url, ownerApi("/api/dashboard/auth/logout"));
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.credentials, "include");
  assert.equal((calls[0].init.headers as Record<string, string>)["X-Jet-CSRF"], "csrf-live");
  assert.equal(readOwnerSession(), null);
  assert.equal(storage.items.has(sessionKey), false);
});

test("owner API helpers use the cookie and CSRF header", async () => {
  await loadOwnerSession(async () =>
    jsonResponse(200, { ok: true, ownerId: "fixture-owner", ownerName: "Fixture", email: "owner@example.test", csrfToken: "csrf-live" }),
  );
  bindOwnerIntake({ ownerId: "fixture-owner", ownerName: "Fixture", email: "owner@example.test" });
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (url, init) => {
    calls.push({ url: String(url), init: init ?? {} });
    if (String(url).includes("/api/dashboard/estimates?")) {
      return jsonResponse(200, { estimates: [] });
    }
    return jsonResponse(200, { ok: true, estimate: { id: fixture.id } });
  };
  const previous = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    const listed = await fetchRemoteEstimates();
    assert.deepEqual(listed, []);
    await patchEstimate(fixture);
    const removed = await deleteSubmission("missing_lead");
    assert.equal(removed, true);
    publishEstimate(fixture);
    await postOwnerAdvisor([{ role: "user", content: "Status?" }], "Fixture", {});
  } finally {
    globalThis.fetch = previous;
  }

  const list = calls.find((call) => call.url.includes("/api/dashboard/estimates?"));
  const patch = calls.find((call) => call.init.method === "PATCH");
  const deleted = calls.find((call) => call.init.method === "DELETE");
  const created = calls.find((call) => call.init.method === "POST" && call.url.endsWith("/api/dashboard/estimates"));
  const advisor = calls.find((call) => call.url.includes("/api/dashboard/ai-agent/chat"));
  assert.equal(list?.init.credentials, "include");
  assert.equal((list?.init.headers as Record<string, string> | undefined)?.Authorization, undefined);
  assert.equal(patch?.init.credentials, "include");
  assert.equal(new Headers(patch?.init.headers).get("X-Jet-CSRF"), "csrf-live");
  assert.equal((new Headers(patch?.init.headers).get("Authorization") ?? undefined), undefined);
  assert.equal(deleted?.init.credentials, "include");
  assert.equal(new Headers(deleted?.init.headers).get("X-Jet-CSRF"), "csrf-live");
  assert.equal(created?.init.credentials, "include");
  assert.equal(new Headers(created?.init.headers).get("X-Jet-CSRF"), "csrf-live");
  assert.equal(advisor?.init.credentials, "include");
  assert.equal(new Headers(advisor?.init.headers).get("X-Jet-CSRF"), "csrf-live");
  assert.equal((new Headers(advisor?.init.headers).get("Authorization") ?? undefined), undefined);
});

test("same-origin mode uses a relative API base", () => {
  const env = import.meta.env as { VITE_API_SAME_ORIGIN?: string };
  const previous = env.VITE_API_SAME_ORIGIN;
  env.VITE_API_SAME_ORIGIN = "true";
  try {
    assert.equal(apiOrigin(), "");
    assert.equal(ownerApi("/api/dashboard/auth/me"), "/api/dashboard/auth/me");
  } finally {
    env.VITE_API_SAME_ORIGIN = previous;
  }
});

test("visible copy does not use retired brand names", () => {
  const brandA = String.fromCharCode(78) + "oblezu";
  const brandB = String.fromCharCode(69) + "mber";
  const pattern = new RegExp(`${brandA}|${brandB}`);
  const roots = [path.join(root, "src"), path.join(root, "dashboard", "src"), path.join(root, "dist")];
  const offenders: string[] = [];
  function walk(dir: string): void {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === "assets") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (entry.name.endsWith(".test.ts")) continue;
      const ext = path.extname(entry.name);
      const html = ext === ".html";
      const source = [".tsx", ".jsx", ".html", ".css"].includes(ext);
      if (!html && !source) continue;
      if (full.includes(`${path.sep}dist${path.sep}`) && !html) continue;
      const text = fs.readFileSync(full, "utf8").replace(/https?:\/\/[^\s"'`)]+/g, "");
      if (pattern.test(text)) offenders.push(path.relative(root, full));
    }
  }
  for (const dir of roots) walk(dir);
  assert.deepEqual(offenders, []);
});

test("login stops with cookie-blocked when the browser drops the session cookie", async () => {
  let assigned = "";
  let n = 0;
  const result = await submitOwnerLogin(
    "owner@example.test",
    "fixture-password",
    (href) => {
      assigned = href;
    },
    async () => {
      n += 1;
      if (n === 1) {
        return jsonResponse(200, { ok: true, ownerId: "fixture-owner", ownerName: "Fixture Shop", email: "owner@example.test", csrfToken: "csrf-fixture" });
      }
      return jsonResponse(401, { error: "Sign in required." });
    },
  );
  assert.equal(result, "cookie-blocked");
  assert.equal(assigned, "");
  assert.equal(n, 2);
  assert.equal(readOwnerMemory(), null);
});

test("owner calls use the first-party API host", () => {
  assert.equal(ownerApi("/api/dashboard/auth/me"), "https://api.calljetai.com/api/dashboard/auth/me");
});
