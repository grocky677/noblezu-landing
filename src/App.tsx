import { useCallback, useEffect, useRef, useState } from "react";
import { CookieBanner } from "./components/CookieBanner";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Demo } from "./pages/Demo";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Missing } from "./pages/Missing";
import { Pricing } from "./pages/Pricing";
import { Quote } from "./pages/Quote";
import { Router, useRouter } from "./router";
import { pageForLocation, syncDocumentHead } from "./seo";

function Shell() {
  const { route, pathname } = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("cookies") === "open" || window.location.hash === "#cookie-settings") {
      setSettingsOpen(true);
    }
  }, []);

  const previousRoute = useRef(route);

  useEffect(() => {
    syncDocumentHead(pageForLocation(route === "missing" ? "/404" : pathname));
    const main = document.getElementById("main");
    if (!main) return;
    if (previousRoute.current === route) {
      if (route === "home" && window.location.hash) {
        document.querySelector(window.location.hash)?.scrollIntoView();
      }
      return;
    }
    previousRoute.current = route;
    main.focus({ preventScroll: true });
  }, [route, pathname]);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        {route === "home" ? <Home /> : null}
        {route === "pricing" ? <Pricing /> : null}
        {route === "demo" ? <Demo /> : null}
        {route === "quote" ? <Quote /> : null}
        {route === "login" ? <Login /> : null}
        {route === "missing" ? <Missing /> : null}
      </main>
      <Footer onCookies={openSettings} />
      <CookieBanner settingsOpen={settingsOpen} onOpenSettings={openSettings} onCloseSettings={closeSettings} />
    </>
  );
}

export default function App() {
  return (
    <Router>
      <Shell />
    </Router>
  );
}
