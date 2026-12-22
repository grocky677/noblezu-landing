import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { DEMO_BOOKING_URL } from "../site";

const BOOKING_CTA = /Book a Demo|Work With Us|Get Started/;

function stubLocation(pathname: string) {
  const replace = vi.fn();
  vi.stubGlobal("location", {
    hostname: "localhost",
    origin: "http://localhost",
    href: `http://localhost${pathname}`,
    pathname,
    search: "",
    hash: "",
    assign: vi.fn(),
    replace,
  });
  return replace;
}

function bookingCtas() {
  return screen.getAllByRole("link").filter((link) => BOOKING_CTA.test(link.textContent ?? ""));
}

describe("direct live demo booking", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends every Book a Demo, Work With Us, and Get Started control to the live calendar", () => {
    render(<App />);
    const ctas = bookingCtas();
    expect(ctas.length).toBeGreaterThan(0);
    for (const link of ctas) {
      expect(link).toHaveAttribute("href", DEMO_BOOKING_URL);
    }
    expect(screen.getAllByRole("link", { name: "Sign In" }).every((link) => link.getAttribute("href") === "/login")).toBe(
      true,
    );
    expect(screen.getByRole("link", { name: "Email Jet" })).toHaveAttribute("href", "mailto:calljetai03@gmail.com");
    expect(screen.getAllByRole("link", { name: "Overview" }).every((link) => link.getAttribute("href") === "/#overview")).toBe(
      true,
    );
    expect(screen.getAllByRole("link", { name: "Services" }).every((link) => link.getAttribute("href") === "/#services")).toBe(
      true,
    );
    expect(screen.getAllByRole("link", { name: "Pricing" }).every((link) => link.getAttribute("href") === "/pricing")).toBe(
      true,
    );
  });

  it("sends pricing Book a Demo and Get Started to the live calendar", () => {
    window.history.replaceState(null, "", "/pricing");
    render(<App />);
    const ctas = bookingCtas();
    expect(ctas.length).toBeGreaterThan(0);
    for (const link of ctas) {
      expect(link).toHaveAttribute("href", DEMO_BOOKING_URL);
    }
    expect(screen.getByRole("link", { name: /Get Started/ })).toHaveAttribute("href", DEMO_BOOKING_URL);
  });

  it("sends the 404 Book a Demo control to the live calendar", () => {
    window.history.replaceState(null, "", "/missing-page");
    render(<App />);
    expect(screen.getByTestId("missing-page")).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Book a Demo" }).every((link) => link.getAttribute("href") === DEMO_BOOKING_URL),
    ).toBe(true);
  });

  it("redirects /demo to the live calendar and shows a fallback with no mailto form", () => {
    window.history.replaceState(null, "", "/demo");
    const replace = stubLocation("/demo");
    render(<App />);
    expect(replace).toHaveBeenCalledWith(DEMO_BOOKING_URL);
    expect(screen.getByTestId("demo-page")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("BookYour15-Minute");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("LiveDemo");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Jet AI.");
    expect(screen.getByRole("link", { name: /Book Your 15-Minute Live Demo/ })).toHaveAttribute("href", DEMO_BOOKING_URL);
    expect(screen.queryByTestId("demo-form")).toBeNull();
    expect(screen.queryByTestId("demo-confirm")).toBeNull();
    expect(screen.queryByText(/note is ready/i)).toBeNull();
    expect(screen.queryByText(/Nothing has been stored on this site/i)).toBeNull();
    expect(document.querySelector("form")).toBeNull();
    expect(document.querySelector('a[href^="mailto:"]')).toHaveAttribute("href", "mailto:calljetai03@gmail.com");
  });

  it("redirects /work-with-us to the live calendar with the same fallback", () => {
    window.history.replaceState(null, "", "/work-with-us");
    const replace = stubLocation("/work-with-us");
    render(<App />);
    expect(replace).toHaveBeenCalledWith(DEMO_BOOKING_URL);
    expect(screen.queryByTestId("demo-form")).toBeNull();
    expect(screen.getByRole("link", { name: /Book Your 15-Minute Live Demo/ })).toHaveAttribute("href", DEMO_BOOKING_URL);
  });
});
