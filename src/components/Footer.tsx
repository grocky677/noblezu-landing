const LINKS = [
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
      <p>© 2026 Noblezu</p>
      <nav aria-label="Policies">
        {LINKS.map(([label, href]) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
        <button type="button" onClick={onCookies}>
          Cookie Settings
        </button>
      </nav>
    </footer>
  );
}
