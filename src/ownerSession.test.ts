import { beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_KEY, readOwnerSession, requireOwnerSession } from "../dashboard/src/auth.js";

describe("readOwnerSession", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("rejects a missing token, a missing owner, and a demo owner", () => {
    expect(readOwnerSession()).toBeNull();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ email: "a@example.test", ownerId: "demo" }));
    expect(readOwnerSession()).toBeNull();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: "tok", ownerId: "demo" }));
    expect(readOwnerSession()).toBeNull();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: "tok" }));
    expect(readOwnerSession()).toBeNull();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: "tok", ownerId: "owner-bee", email: "bee@example.test" }));
    expect(readOwnerSession()).toMatchObject({ token: "tok", ownerId: "owner-bee", email: "bee@example.test" });
  });

  it("sends a visitor with no session to /login", () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { replace, assign: vi.fn(), pathname: "/dashboard/", href: "http://localhost/dashboard/" });
    expect(requireOwnerSession()).toBe(false);
    expect(replace).toHaveBeenCalledWith("/login");
  });
});
