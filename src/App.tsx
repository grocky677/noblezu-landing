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
import { Router, useRouter, type RouteId } from "./router";

const META: Record<RouteId, { title: string; description: string }> = {
  home: {
    title: "Jet",
    description:
      "Jet captures live visual intakes, prices the work from your book, and follows up after you approve the quote. One package, priced for your trade, volume, and setup.",
  },
  pricing: {
    title: "Pricing · Jet",
    description:
      "Custom pricing, tailored to your business. One Jet package: FaceTime intake, owner dashboard, quoting, and lead follow-up.",
  },
  demo: {
    title: "Book a Demo · Jet",
    description: "Book a 15-minute Jet walkthrough. Test the AI FaceTime visual intake live and see a quote wait for your approval.",
  },
  quote: {
    title: "Get a Free Visual Estimate · Jet",
    description:
      "Homeowner visual estimate for HVAC, plumbing, roofing, auto detailing, and home services. The free estimate waits for the business owner to approve it.",
  },
  login: {
    title: "Sign In · Jet",
    description: "Business owner sign in for the Jet dashboard.",
  },
  missing: {
    title: "Page not found · Jet",
    description: "That page is not on the Jet site.",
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
