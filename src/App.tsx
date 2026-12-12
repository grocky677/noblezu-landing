import { useCallback, useEffect, useState } from "react";
import { BestFor } from "./components/BestFor";
import { Close } from "./components/Close";
import { CookieBanner } from "./components/CookieBanner";
import { DemoModal } from "./components/DemoModal";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Offer } from "./components/Offer";
import { ScrollShowcase } from "./components/ScrollShowcase";
import { bindPageMotion } from "./motion";

export default function App() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const openDemo = useCallback(() => setDemoOpen(true), []);
  const closeDemo = useCallback(() => setDemoOpen(false), []);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  useEffect(() => bindPageMotion(), []);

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
      <Header onDemo={openDemo} />
      <main id="main">
        <div id="top" className="first-screen">
          <Hero onDemo={openDemo} />
          <BestFor />
        </div>
        <ScrollShowcase />
        <Offer />
        <Close onDemo={openDemo} />
      </main>
      <Footer onCookies={openSettings} />
      <CookieBanner settingsOpen={settingsOpen} onOpenSettings={openSettings} onCloseSettings={closeSettings} />
      <DemoModal open={demoOpen} onClose={closeDemo} />
    </>
  );
}
