import { beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_KEY, readOwnerSession, requireOwnerSession } from "../dashboard/src/auth.js";
import { clearOwnerMemory, rememberOwnerForTests } from "./ownerSession";

describe("readOwnerSession", () => {
  beforeEach(() => {
    localStorage.clear();
    clearOwnerMemory();
  });

  it("ignores localStorage and rejects a missing or demo owner", () => {
    expect(readOwnerSession()).toBeNull();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: "tok", ownerId: "owner-bee", email: "bee@example.test" }));
    expect(readOwnerSession()).toBeNull();
    rememberOwnerForTests({ ownerId: "demo", ownerName: "", email: "", csrfToken: "" });
    expect(readOwnerSession()).toBeNull();
    rememberOwnerForTests({ ownerId: "owner-bee", ownerName: "Bee", email: "bee@example.test", csrfToken: "c" });
    expect(readOwnerSession()).toMatchObject({ ownerId: "owner-bee", email: "bee@example.test" });
  });

  it("sends a visitor with no session to /login", () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { replace, assign: vi.fn(), pathname: "/dashboard/", href: "http://localhost/dashboard/" });
    expect(requireOwnerSession()).toBe(false);
    expect(replace).toHaveBeenCalledWith("/login");
  });
});
