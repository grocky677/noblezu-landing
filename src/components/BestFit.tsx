import { useEffect, useRef, useState } from "react";
import { GravityWell } from "./GravityWell";
import { RouteLink } from "../router";
import { useReducedMotion } from "../useReducedMotion";

const CATEGORIES = [
  {
    title: "HVAC",
    body: "Furnaces, AC condensers, heat pumps & ductless installs",
    image: "/assets/trades/hvac.jpg",
    alt: "Technician servicing an outdoor air conditioner",
    focus: "68% 42%",
  },
  {
    title: "Plumbing",
    body: "Water heaters, leaks, repipes & fixture replacements",
    image: "/assets/trades/plumbing.jpg",
    alt: "Plumber replacing a drainpipe under a sink",
    focus: "34% 42%",
  },
  {
    title: "Roofing",
    body: "Storm damage, shingle wear, flashing & full replacements",
    image: "/assets/trades/roofing.jpg",
    alt: "Roofer installing architectural shingles",
    focus: "46% 36%",
  },
  {
    title: "Fence & Gate Pros",
    body: "Privacy, vinyl, chain link & custom gate installs",
    image: "/assets/trades/fence.jpg",
    alt: "Contractor installing a cedar wood privacy fence",
    focus: "24% 40%",
  },
  {
    title: "Auto Detailing",
    body: "Paint correction, ceramic coating & interior restorations",
    image: "/assets/trades/auto-body.jpg",
    alt: "Technician repairing a dented glossy car door",
    focus: "40% 42%",
  },
  {
    title: "Home Services",
    body: "Electrical, garage doors, remodeling & general trades",
    image: "/assets/trades/home-services.jpg",
    alt: "Technician inspecting a residential electrical panel and garage wiring",
    focus: "62% 40%",
  },
] as const;

const SHOP_COPY =
  "A homeowner describes a noise. Someone still drives across town. The diagnosis takes ten minutes, and the truck was never the right first tool. They open your link, point the camera, and Jet prices the job from your book. The quote stays held until you approve it. Then the message goes out.";

const POINTS = [
  { n: "24/7", l: "Lead capture", s: "The phone can answer when the shop cannot." },
  { n: "0", l: "Look-only rolls", s: "The aim is a quote before the van leaves." },
  { n: "1", l: "Package", s: "Intake, desk, quote, and follow-up." },
] as const;

export function BestFit() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setShown(true);
      return;
    }
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const target = node.querySelector(".best-fit-track") ?? node;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.22, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <section className="best-fit" id="best-fit" ref={sectionRef} aria-labelledby="shop-heading" data-testid="best-fit">
      <div className="best-fit-pin">
        <GravityWell />
        <div className="wrap best-fit-copy">
          <p className="eyebrow">The shop</p>
          <h2 id="shop-heading" className="shop-title">
            Stop sending trucks just to look.
          </h2>
          <p className="shop-copy">{SHOP_COPY}</p>
          <dl className="shop-stats">
            {POINTS.map((point) => (
              <div key={point.l}>
                <dt>
                  <span>{point.n}</span>
                  {point.l}
                </dt>
                <dd>{point.s}</dd>
              </div>
            ))}
          </dl>
          <h3 id="best-fit-heading" className="best-fit-title">
            BEST FIT FOR
          </h3>
        </div>
        <div className="best-fit-viewport">
          <div className={shown ? "best-fit-track is-in" : "best-fit-track"}>
            {CATEGORIES.map((item) => (
              <article key={item.title} className="best-fit-card">
                <div className="best-fit-photo">
                  <img src={item.image} alt={item.alt} width={1152} height={864} style={{ objectPosition: item.focus }} />
                </div>
                <div className="best-fit-card-copy">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="shop-actions">
          <RouteLink className="btn btn-light" href="/demo">
            Book a Demo <span aria-hidden="true">→</span>
          </RouteLink>
        </div>
      </div>
    </section>
  );
}
