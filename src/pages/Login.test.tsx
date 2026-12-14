import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Router } from "../router";
import { clearOwnerMemory, readOwnerMemory, submitOwnerLogin } from "../ownerSession";
import { Login } from "./Login";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("submitOwnerLogin", () => {
  beforeEach(() => {
    localStorage.clear();
    clearOwnerMemory();
  });

  it("keeps the profile in memory, stores no token, and redirects on success", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(200, { ok: true, ownerId: "jet", ownerName: "Jet", email: "owner@example.test", csrfToken: "csrf-1" }));
    const assign = vi.fn();
    expect(await submitOwnerLogin("owner@example.test", "pw", assign, fetchImpl as unknown as typeof fetch)).toBe(true);
    expect(readOwnerMemory()).toMatchObject({ ownerId: "jet", csrfToken: "csrf-1" });
    expect(localStorage.getItem("jet_owner_session")).toBeNull();
    expect(assign).toHaveBeenCalledWith("/dashboard/");
    const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.credentials).toBe("include");
    expect(new Headers(init.headers).get("X-Jet-Session")).toBe("cookie");
  });

  it("sends the owner back to the booking request from the email link", async () => {
    vi.stubGlobal("location", {
      hash: "#/bookings?request=est_ada",
      pathname: "/login",
      href: "http://localhost/login#/bookings?request=est_ada",
    });
    const fetchImpl = vi.fn(async () => jsonResponse(200, { ok: true, ownerId: "jet", ownerName: "Jet", email: "owner@example.test", csrfToken: "csrf-1" }));
    const assign = vi.fn();
    expect(await submitOwnerLogin("owner@example.test", "pw", assign, fetchImpl as unknown as typeof fetch)).toBe(true);
    expect(assign).toHaveBeenCalledWith("/dashboard/#/bookings?request=est_ada");
    vi.unstubAllGlobals();
  });

  it("stores nothing on 401, 404, 500, or a network error", async () => {
    for (const status of [401, 404, 500]) {
      const fetchImpl = vi.fn(async () => jsonResponse(status, { error: "no" }));
      expect(await submitOwnerLogin("owner@example.test", "pw", vi.fn(), fetchImpl as unknown as typeof fetch)).toBe(false);
      expect(readOwnerMemory()).toBeNull();
    }
    const failing = vi.fn(async () => {
      throw new Error("offline");
    });
    await expect(submitOwnerLogin("owner@example.test", "pw", vi.fn(), failing as unknown as typeof fetch)).rejects.toThrow();
    expect(readOwnerMemory()).toBeNull();
  });
});

describe("Login form", () => {
  beforeEach(() => {
    localStorage.clear();
    clearOwnerMemory();
  });

  it("shows the error and does not store a session when the server says 401", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(401, { error: "Invalid email or password." })));
    render(
      <Router>
        <Login />
      </Router>,
    );
    await userEvent.type(screen.getByLabelText("Email"), "owner@example.test");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
    expect(localStorage.getItem("jet_owner_session")).toBeNull();
    vi.unstubAllGlobals();
  });
});
