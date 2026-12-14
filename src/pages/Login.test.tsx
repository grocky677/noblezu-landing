import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Router } from "../router";
import { Login, SESSION_KEY, hasOwnerSession, signInOwner } from "./Login";

const TOKEN = "test-token-not-a-secret";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("signInOwner", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("stores a session and redirects when the server accepts the password", async () => {
    const assign = vi.fn();
    const fetchImpl = vi.fn(async () =>
      jsonResponse(200, {
        ok: true,
        token: TOKEN,
        ownerId: "owner-jay",
        ownerName: "Jay Example",
        email: "owner@example.test",
      }),
    );
    const result = await signInOwner("owner@example.test", "correct-horse", {
      fetch: fetchImpl,
      assign,
      now: () => 1000,
    });
    expect(result).toEqual({ ok: true });
    expect(assign).toHaveBeenCalledWith("/dashboard/");
    const stored = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    expect(stored).toMatchObject({
      token: TOKEN,
      ownerId: "owner-jay",
      ownerName: "Jay Example",
      email: "owner@example.test",
      loggedInAt: 1000,
    });
    expect(fetchImpl.mock.calls[0][0]).toBe("https://visual-intake-demo.onrender.com/api/dashboard/auth/login");
  });

  it("shows an error and stores nothing on 401", async () => {
    const assign = vi.fn();
    const result = await signInOwner("owner@example.test", "wrong-password", {
      fetch: vi.fn(async () => jsonResponse(401, { ok: false })),
      assign,
    });
    expect(result).toEqual({ ok: false, error: "Invalid email or password." });
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(assign).not.toHaveBeenCalled();
  });

  it("does not create a session on 404, 500, or a network error", async () => {
    const missing = await signInOwner("owner@example.test", "wrong-password", {
      fetch: vi.fn(async () => jsonResponse(404, { ok: false })),
    });
    expect(missing).toEqual({ ok: false, error: "Invalid email or password." });
    const down = await signInOwner("owner@example.test", "wrong-password", {
      fetch: vi.fn(async () => jsonResponse(503, {})),
    });
    expect(down).toEqual({ ok: false, error: "Sign-in is unavailable, try again." });
    const offline = await signInOwner("owner@example.test", "wrong-password", {
      fetch: vi.fn(async () => {
        throw new Error("offline");
      }),
    });
    expect(offline).toEqual({ ok: false, error: "Sign-in is unavailable, try again." });
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("refuses a demo owner id even when the server returns 200", async () => {
    const assign = vi.fn();
    const result = await signInOwner("owner@example.test", "whatever", {
      fetch: vi.fn(async () => jsonResponse(200, { ok: true, token: TOKEN, ownerId: "demo" })),
      assign,
    });
    expect(result.ok).toBe(false);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(assign).not.toHaveBeenCalled();
  });
});

describe("hasOwnerSession", () => {
  it("requires a token and a non-demo owner", () => {
    expect(hasOwnerSession(null)).toBe(false);
    expect(hasOwnerSession(JSON.stringify({ email: "a@example.test", ownerId: "demo" }))).toBe(false);
    expect(hasOwnerSession(JSON.stringify({ token: TOKEN, ownerId: "demo" }))).toBe(false);
    expect(hasOwnerSession(JSON.stringify({ token: TOKEN, ownerId: "owner-jay" }))).toBe(true);
  });
});

describe("Login form", () => {
  it("shows the error and does not store a session when the server says 401", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(401, { ok: false })),
    );
    const user = userEvent.setup();
    render(
      <Router>
        <Login />
      </Router>,
    );
    await user.type(screen.getByLabelText("Email"), "owner@example.test");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
