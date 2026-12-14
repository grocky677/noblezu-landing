import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { RECORDING_CONSENT_WORDING, TEXT_CONSENT_WORDING } from "../consentCopy";
import { Footer } from "../components/Footer";
import { PUBLIC_ESTIMATES_URL } from "../ownerApi";
import { Router } from "../router";
import { Login } from "./Login";
import { Quote } from "./Quote";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function mockFetch() {
  const fetchImpl = vi.fn(async (url: string) => {
    if (String(url).includes("/api/public/form-token")) return json(200, { formToken: "form-token-test" });
    return json(200, { ok: true });
  });
  vi.stubGlobal("fetch", fetchImpl);
  return fetchImpl;
}

async function fillQuote(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText("Trade"), "HVAC");
  await user.type(screen.getByLabelText("Your name"), "Pat Example");
  await user.type(screen.getByLabelText("Phone"), "5555550100");
  await user.type(screen.getByLabelText("Email"), "pat@example.test");
  await user.type(screen.getByLabelText("Service address"), "1 Example Street");
  await user.type(screen.getByLabelText("Issue"), "The furnace will not ignite at all.");
}

describe("quote consent and bot fields", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, "", "/quote");
  });

  it("sends the consent wording, an empty honeypot, and the form token", async () => {
    const fetchImpl = mockFetch();
    const user = userEvent.setup();
    render(
      <Router>
        <Quote />
      </Router>,
    );
    const textBox = screen.getByRole("checkbox", { name: /Text me about my estimate/ });
    const recordingBox = screen.getByRole("checkbox", { name: new RegExp(RECORDING_CONSENT_WORDING) });
    expect(textBox).not.toBeChecked();
    expect(recordingBox).not.toBeChecked();
    expect(textBox.closest("label")?.textContent).toContain(TEXT_CONSENT_WORDING);
    expect(screen.getAllByRole("link", { name: "Privacy Policy" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Terms" }).length).toBeGreaterThan(0);
    const honeypot = document.querySelector<HTMLInputElement>('input[name="hp_company_site"]');
    expect(honeypot?.closest("[aria-hidden='true']")).toBeTruthy();
    expect(honeypot?.tabIndex).toBe(-1);
    expect(honeypot?.value).toBe("");

    await fillQuote(user);
    await user.click(screen.getByRole("button", { name: /Get my free estimate/ }));
    await screen.findByTestId("quote-confirm");
    const post = fetchImpl.mock.calls.find(([url, init]) => String(url) === PUBLIC_ESTIMATES_URL && init?.method === "POST");
    expect(post).toBeTruthy();
    const body = JSON.parse(String(post?.[1]?.body));
    expect(body.textConsent).toBe(false);
    expect(body.textConsentText).toBe(TEXT_CONSENT_WORDING);
    expect(body.recordingConsent).toBe(false);
    expect(body.hp_company_site).toBe("");
    expect(body.formToken).toBe("form-token-test");
    expect(body).not.toHaveProperty("ownerId");
  });

  it("sends a checked consent and a filled honeypot unchanged", async () => {
    const fetchImpl = mockFetch();
    const user = userEvent.setup();
    render(
      <Router>
        <Quote />
      </Router>,
    );
    await user.click(screen.getByRole("checkbox", { name: /Text me about my estimate/ }));
    await user.click(screen.getByRole("checkbox", { name: new RegExp(RECORDING_CONSENT_WORDING) }));
    const honeypot = document.querySelector<HTMLInputElement>('input[name="hp_company_site"]');
    expect(honeypot).toBeTruthy();
    fireEvent.change(honeypot as HTMLInputElement, { target: { value: "https://bot.example" } });
    await fillQuote(user);
    await user.click(screen.getByRole("button", { name: /Get my free estimate/ }));
    await screen.findByTestId("quote-confirm");
    const post = fetchImpl.mock.calls.find(([, init]) => init?.method === "POST");
    const body = JSON.parse(String(post?.[1]?.body));
    expect(body.textConsent).toBe(true);
    expect(body.textConsentText).toBe(TEXT_CONSENT_WORDING);
    expect(body.recordingConsent).toBe(true);
    expect(body.hp_company_site).toBe("https://bot.example");
  });
});

describe("accessibility of the form and sign-in", () => {
  beforeEach(() => {
    mockFetch();
    window.history.replaceState(null, "", "/quote");
  });

  it("has no axe violations on the quote form, sign-in, or footer", async () => {
    const quote = render(
      <Router>
        <Quote />
      </Router>,
    );
    expect(await axe(quote.container)).toHaveNoViolations();
    quote.unmount();
    window.history.replaceState(null, "", "/login");
    const login = render(
      <Router>
        <Login />
      </Router>,
    );
    expect(await axe(login.container)).toHaveNoViolations();
    login.unmount();
    const footer = render(
      <Router>
        <Footer onCookies={() => undefined} />
      </Router>,
    );
    expect(await axe(footer.container)).toHaveNoViolations();
  });
});
