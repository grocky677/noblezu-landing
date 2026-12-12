import { useCallback, useEffect, useState } from "react";
import { CookieBanner } from "./components/CookieBanner";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Services } from "./components/Services";

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("cookies") === "open" || window.location.hash === "#cookie-settings") {
      setSettingsOpen(true);
    }
  }, []);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Services />
      </main>
      <Footer onCookies={openSettings} />
      <CookieBanner settingsOpen={settingsOpen} onOpenSettings={openSettings} onCloseSettings={closeSettings} />
    </>
  );
}
