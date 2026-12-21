import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PUBLIC_ESTIMATES_URL } from "./ownerApi";
import {
  VISUAL_INTAKE_API,
  appendSubmission,
  bindOwnerIntake,
  cancelBooking,
  createSubmission,
  deleteRemoteEstimates,
  deleteSubmission,
  fetchRemoteEstimates,
  ownerSessionLost,
  holdSubmission,
  patchEstimate,
  publishEstimate,
  releaseOwnerIntake,
  fromDashboardEstimate,
  toDashboardEstimate,
  type Submission,
} from "./liveIntake";

function sample(): Submission {
  return createSubmission({
    trade: "HVAC",
    name: "Pat Example",
    phone: "5555550100",
    email: "pat@example.test",
    address: "1 Example Street",
    equipment: "Furnace",
    issue: "The furnace will not ignite at all.",
    media: { kind: "none" },
  });
}

function ok(body: unknown = { ok: true, estimates: [] }) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("public quote publish", () => {
  beforeEach(() => {
    localStorage.clear();
    releaseOwnerIntake();
    vi.stubGlobal("fetch", vi.fn(async () => ok()));
  });

  it("posts the estimate contract with no ownerId", async () => {
    const submission = sample();
    appendSubmission(submission);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(PUBLIC_ESTIMATES_URL);
    expect(String(url)).not.toContain("api.calljetai.com");
    expect(String(url)).not.toContain("ownerId");
    const body = JSON.parse(String(init?.body));
    expect(body).toEqual(toDashboardEstimate(submission));
    expect(body).not.toHaveProperty("ownerId");
    expect(body).toMatchObject({
      source: "quote",
      trade: "HVAC",
      customerName: "Pat Example",
      phone: "5555550100",
      email: "pat@example.test",
      address: "1 Example Street",
      status: "pending_approval",
    });
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBeNull();
  });
});

describe("owner calls never request ownerId=demo", () => {
  beforeEach(() => {
    localStorage.clear();
    releaseOwnerIntake();
    vi.stubGlobal("fetch", vi.fn(async () => ok({ ok: true, estimates: [], estimate: null })));
  });

  it("keeps ownerId out of every intake request", async () => {
    const submission = sample();
    bindOwnerIntake({
      token: "owner-token-test",
      ownerId: "owner-bee",
      ownerName: "Bee Example",
      email: "bee@example.test",
    });
    await publishEstimate(submission);
    await patchEstimate(submission);
    deleteRemoteEstimates();
    await deleteSubmission(submission.id);
    await cancelBooking(submission.id, submission);
    await fetchRemoteEstimates();

    const calls = vi.mocked(fetch).mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    for (const [url, init] of calls) {
      const target = String(url);
      expect(target).not.toContain("ownerId");
      expect(target).not.toContain("ownerId=demo");
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      expect(body).not.toHaveProperty("ownerId");
      const headers = new Headers(init?.headers);
      if (headers.get("Authorization")) {
        expect(headers.get("Authorization")).toBe("Bearer owner-token-test");
      }
    }
  });

  it("does not treat a demo session as an owner", () => {
    bindOwnerIntake({ ownerId: "demo", email: "a@example.test" });
    bindOwnerIntake({ token: "tok", ownerId: "demo" });
    expect(localStorage.getItem("jet_live_submissions_v1:demo")).toBeNull();
  });
});

describe("booking statuses from the dashboard API", () => {
  it("keeps requested and proposed visits", () => {
    const requested = fromDashboardEstimate({
      id: "est_ada",
      status: "approved",
      customerName: "Ada",
      issueTitle: "No heat",
      booking: { token: "tok", status: "requested", date: "2026-12-20", notes: "Gate code", history: [] },
    });
    expect(requested?.booking?.status).toBe("requested");
    const proposed = fromDashboardEstimate({
      id: "est_ada",
      status: "approved",
      customerName: "Ada",
      issueTitle: "No heat",
      booking: { token: "tok", status: "proposed", date: "2026-12-21", notes: "", history: [] },
    });
    expect(proposed?.booking?.status).toBe("proposed");
  });
});

describe("liveIntake source", () => {
  it("does not default an owner to demo", () => {
    const source = readFileSync(path.join(process.cwd(), "src/liveIntake.ts"), "utf8");
    expect(source).not.toContain("ownerId=demo");
    expect(source).not.toContain('ownerId: "demo"');
    expect(source).not.toContain("|| \"demo\"");
  });
});

describe("estimate range mapping", () => {
  it("reads quoteLow and quoteHigh from the dashboard API", () => {
    const mapped = fromDashboardEstimate({
      id: "est_range",
      createdAt: "2026-12-01T15:04:00.000Z",
      status: "pending_approval",
      trade: "HVAC",
      customerName: "Pat Example",
      phone: "5555550100",
      email: "pat@example.test",
      address: "1 Example Street",
      equipment: "Furnace",
      issueTitle: "No heat",
      issueSummary: "The furnace will not ignite.",
      lineItems: [{ id: "li_1", label: "Labor", description: "Visit", price: 1500 }],
      total: 1500,
      quoteLow: 1500,
      quoteHigh: 1800,
      ownerNote: "",
      approvedAt: null,
    });
    expect(mapped?.quoteLow).toBe(1500);
    expect(mapped?.quoteHigh).toBe(1800);
    const body = toDashboardEstimate(mapped!);
    expect(body.quoteLow).toBe(1500);
    expect(body.quoteHigh).toBe(1800);
  });
});

describe("owner refresh on an expired session", () => {
  it("flags the session as lost on 401 and clears it on the next success", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Sign in required." }), { status: 401 })));
    expect(await fetchRemoteEstimates("active")).toBeNull();
    expect(ownerSessionLost()).toBe(true);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true, estimates: [] }), { status: 200 })));
    expect(await fetchRemoteEstimates("active")).toEqual([]);
    expect(ownerSessionLost()).toBe(false);
  });
});
