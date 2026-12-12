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

  const showBanner = ready && !hasChoice && !settingsOpen;

  useEffect(() => {
    document.body.classList.toggle("has-consent-banner", showBanner);
    return () => document.body.classList.remove("has-consent-banner");
  }, [showBanner]);

  const save = (choice: ConsentChoice, allowOptional: boolean) => {
    writeConsent(choice, allowOptional);
    setOptional(allowOptional);
    setHasChoice(true);
    onCloseSettings();
  };

  if (!ready) return null;

  return (
    <>
      {showBanner ? (
        <div className="cookie-bar" role="region" aria-label="Cookie consent" data-testid="cookie-banner">
          <p>This site stores one essential choice on this device. No analytics or advertising cookies.</p>
          <div className="cookie-actions">
            <button type="button" onClick={() => save("essential", false)}>
              Essential only
            </button>
            <button type="button" onClick={onOpenSettings}>
              Cookie settings
            </button>
            <button type="button" onClick={() => save("all", true)}>
              Accept all
            </button>
          </div>
        </div>
      ) : null}

      {settingsOpen ? (
        <div className="cookie-scrim">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-dialog-title"
            tabIndex={-1}
            className="cookie-dialog"
            data-testid="cookie-settings"
          >
            <div className="cookie-dialog-head">
              <h2 id="cookie-dialog-title">Cookie settings</h2>
              <button type="button" onClick={closeSettings}>
                Close
              </button>
            </div>
            <div className="cookie-option">
              <p className="cookie-option-title">Essential. Always on.</p>
              <p>Remembers this choice in local storage for up to 12 months. It stays on your device.</p>
            </div>
            <label className="cookie-option cookie-check">
              <input type="checkbox" checked={optional} onChange={(event) => setOptional(event.target.checked)} />
              <span>
                <span className="cookie-option-title">Optional. None are in use.</span>
                No analytics, advertising, or third-party embeds load today. This switch is saved so a future embed cannot load unless you allow it.
              </span>
            </label>
            <div className="cookie-actions">
              <button type="button" onClick={() => save("essential", false)}>
                Essential only
              </button>
              <button type="button" onClick={() => save(optional ? "all" : "essential", optional)}>
                Save preferences
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
