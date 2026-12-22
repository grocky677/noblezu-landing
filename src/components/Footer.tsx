import { RouteLink } from "../router";
import { DEMO_BOOKING_URL } from "../site";

const POLICIES = [
  ["Privacy Policy", "/privacy-policy.html"],
  ["Terms & Conditions", "/terms.html"],
  ["Cookie Policy", "/cookie-policy.html"],
  ["Accessibility", "/accessibility.html"],
  ["Refund & Cancellation", "/refund-policy.html"],
] as const;

type Props = {
  onCookies: () => void;
};

export function Footer({ onCookies }: Props) {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <p className="footer-mark">JET</p>
          <p className="footer-place">New York, United States</p>
        </div>
        <nav aria-label="Pages">
          <RouteLink href="/#overview">Overview</RouteLink>
          <RouteLink href="/#services">Services</RouteLink>
          <RouteLink href="/pricing">Pricing</RouteLink>
          <RouteLink href={DEMO_BOOKING_URL}>Book a Demo</RouteLink>
        </nav>
        <nav aria-label="Policies">
          {POLICIES.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
          <button type="button" onClick={onCookies}>
            Cookie Settings
          </button>
        </nav>
      </div>
      <div className="wrap footer-base">
        <p>© 2026 Jet</p>
        <p>
          <a href="mailto:calljetai03@gmail.com">Email Jet</a>
        </p>
      </div>
    </footer>
  );
}
