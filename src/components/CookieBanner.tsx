import { useCallback, useEffect, useState } from "react";
import { readConsent, writeConsent, type ConsentChoice } from "../site";
import { useDialog } from "../useDialog";

type Props = {
  settingsOpen: boolean;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
};

export function CookieBanner({ settingsOpen, onOpenSettings, onCloseSettings }: Props) {
  const [ready, setReady] = useState(false);
  const [hasChoice, setHasChoice] = useState(true);
  const [optional, setOptional] = useState(false);
  const closeSettings = useCallback(() => onCloseSettings(), [onCloseSettings]);
  const dialogRef = useDialog(settingsOpen, closeSettings);

  useEffect(() => {
    const saved = readConsent();
    setHasChoice(Boolean(saved));
    setOptional(Boolean(saved?.optional));
    setReady(true);
  }, []);

  const save = (choice: ConsentChoice, allowOptional: boolean) => {
    writeConsent(choice, allowOptional);
    setOptional(allowOptional);
    setHasChoice(true);
    onCloseSettings();
  };

  if (!ready) return null;

  return (
    <>
      {!hasChoice && !settingsOpen ? (
        <div
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-2xl border border-[#C6A15B]/40 bg-[#0D0D12]/95 p-4 shadow-gold backdrop-blur-md sm:inset-x-6"
          role="region"
          aria-label="Cookie consent"
          data-testid="cookie-banner"
        >
          <p className="text-sm leading-snug text-[#F6F1E8]">
            One essential choice is stored on this device. No analytics or advertising cookies.
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button type="button" className="ghost-button px-2 text-[0.62rem] tracking-[0.08em]" onClick={() => save("essential", false)}>
              Essential Only
            </button>
            <button type="button" className="ghost-button px-2 text-[0.62rem] tracking-[0.08em]" onClick={onOpenSettings}>
              Cookie Settings
            </button>
            <button type="button" className="ghost-button px-2 text-[0.62rem] tracking-[0.08em]" onClick={() => save("all", true)}>
              Accept All
            </button>
          </div>
        </div>
      ) : null}

      {settingsOpen ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-3 sm:items-center">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-dialog-title"
            tabIndex={-1}
            className="w-full max-w-lg rounded-3xl border border-[#C6A15B]/50 bg-[#0D0D12] p-5 shadow-gold outline-none sm:p-7"
            data-testid="cookie-settings"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="cookie-dialog-title" className="font-serif text-3xl text-[#F6F1E8]">
                Cookie settings
              </h2>
              <button type="button" className="ghost-button px-3" onClick={closeSettings}>
                Close
              </button>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#C8BBA8]">
              <li className="rounded-2xl border border-[#F6F1E8]/10 p-3">
                <p className="text-[#F6F1E8]">Essential. Always on.</p>
                <p className="mt-1">Remembers this choice in local storage for up to 12 months. It stays on your device.</p>
              </li>
              <li className="rounded-2xl border border-[#F6F1E8]/10 p-3">
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[#C6A15B]"
                    checked={optional}
                    onChange={(event) => setOptional(event.target.checked)}
                  />
                  <span>
                    <span className="block text-[#F6F1E8]">Optional. None are in use.</span>
                    No analytics, advertising, or third-party embeds load today. This switch is saved so a future embed cannot load unless you allow it.
                  </span>
                </label>
              </li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="ghost-button" onClick={() => save("essential", false)}>
                Essential Only
              </button>
              <button
                type="button"
                className="gold-button"
                onClick={() => save(optional ? "all" : "essential", optional)}
              >
                Save preferences
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
