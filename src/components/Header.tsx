import { useEffect, useState } from "react";
import { RouteLink, useRouter } from "../router";
import { DEMO_BOOKING_URL } from "../site";

const LINKS = [
  { href: "/#overview", label: "Overview" },
  { href: "/#services", label: "Services" },
  { href: "/pricing", label: "Pricing", route: "pricing" as const },
  { href: DEMO_BOOKING_URL, label: "Book a Demo" },
];

export function Header() {
  const { route } = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [route]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className={scrolled ? "nav-shell is-scrolled" : "nav-shell"}>
      <div className="nav-pill">
        <RouteLink className="wordmark" href="/">
          JET
        </RouteLink>
        <button
          type="button"
          className="nav-menu"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Close" : "Menu"}
        </button>
        <nav id="site-nav" className={open ? "nav-links is-open" : "nav-links"} aria-label="Primary">
          {LINKS.map((link) => (
            <RouteLink
              key={link.href}
              href={link.href}
              className="nav-link"
              aria-current={link.route && route === link.route ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </RouteLink>
          ))}
          <RouteLink
            className="nav-link nav-signin-menu"
            href="/login"
            aria-current={route === "login" ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            Sign In
          </RouteLink>
        </nav>
        <RouteLink
          className="nav-signin"
          href="/login"
          aria-current={route === "login" ? "page" : undefined}
          onClick={() => setOpen(false)}
        >
          Sign In
        </RouteLink>
        <RouteLink className="nav-cta" href={DEMO_BOOKING_URL} onClick={() => setOpen(false)}>
          Work With Us <span aria-hidden="true">→</span>
        </RouteLink>
      </div>
    </div>
  );
}
