import { SITE } from "../site";
import { BrandMark } from "./BrandMark";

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
    <footer className="border-t border-[#E6C98A]/15 px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="flex items-center gap-3">
          <BrandMark className="h-8 w-8" />
          <div>
            <p className="wordmark text-sm">NOBLEZU</p>
            <p className="mt-1 text-xs text-[#C8BBA8]">Private concierge for service brands · {SITE.place}</p>
          </div>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#C8BBA8]" aria-label="Policies">
          {LINKS.map(([label, href]) => (
            <a key={href} className="underline decoration-[#C6A15B]/40 underline-offset-4 hover:text-[#F6F1E8]" href={href}>
              {label}
            </a>
          ))}
          <button type="button" className="underline decoration-[#C6A15B]/40 underline-offset-4 hover:text-[#F6F1E8]" onClick={onCookies}>
            Cookie Settings
          </button>
        </nav>
        <p className="max-w-3xl text-xs leading-relaxed text-[#C8BBA8]/80">
          © {new Date().getFullYear()} Noblezu. Policy pages are general templates, not legal advice, and are pending review by the owner.{" "}
          <a className="underline decoration-[#C6A15B]/40 underline-offset-4" href={`mailto:${SITE.email}`}>
            {SITE.email}
          </a>
        </p>
      </div>
    </footer>
  );
}
