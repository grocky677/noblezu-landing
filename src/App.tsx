import { useCallback, useEffect, useRef, useState } from "react";
import { CookieBanner } from "./components/CookieBanner";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Demo } from "./pages/Demo";
import { Home } from "./pages/Home";
import { Missing } from "./pages/Missing";
import { Pricing } from "./pages/Pricing";
import { Router, useRouter, type RouteId } from "./router";

const META: Record<RouteId, { title: string; description: string }> = {
  home: {
    title: "Noblezu",
    description:
      "Noblezu captures live visual intakes, prices the work from your book, and answers the phone 24/7 for service businesses. Start with an AI FaceTime link. The flagship is $5,000.",
  },
  pricing: {
    title: "Pricing · Noblezu",
    description:
      "Start with the standalone AI FaceTime link on the site you already have, or add the Growth Suite. The published flagship is $5,000. Other plans are confirmed on a demo.",
  },
  demo: {
    title: "Book a Demo · Noblezu",
    description:
      "Book a 15-minute Noblezu walkthrough. Test the AI FaceTime visual intake live and see a quote wait for your approval.",
  },
  missing: {
    title: "Page not found · Noblezu",
    description: "That page is not on the Noblezu site.",
  },
};

function Shell() {
  const { route } = useRouter();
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
    const meta = META[route];
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", meta.description);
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
  }, [route]);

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
