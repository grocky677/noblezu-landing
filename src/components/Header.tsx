import { BrandMark } from "./BrandMark";

type Props = {
  onDemo: () => void;
};

export function Header({ onDemo }: Props) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[#C6A15B]/20 bg-[#07070A]/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5" aria-label="Noblezu, home">
          <BrandMark className="h-9 w-9 shrink-0" />
          <span className="wordmark">NOBLEZU</span>
        </a>
        <nav className="hidden items-center gap-7 text-[0.72rem] uppercase tracking-[0.18em] text-[#C8BBA8] md:flex" aria-label="Page">
          <a className="hover:text-[#F6F1E8]" href="#trades">Who it&apos;s for</a>
          <a className="hover:text-[#F6F1E8]" href="#system">The system</a>
          <a className="hover:text-[#F6F1E8]" href="#offer">The offer</a>
        </nav>
        <button type="button" className="gold-button shrink-0 px-3 sm:px-4" onClick={onDemo}>
          <span className="sm:hidden">Private Demo</span>
          <span className="hidden sm:inline">Request Private Demo</span>
        </button>
      </div>
    </header>
  );
}
