import { useEffect, useRef, useState } from "react";
import { GravityWell } from "./GravityWell";
import { RouteLink } from "../router";
import { DEMO_BOOKING_URL } from "../site";
import { useReducedMotion } from "../useReducedMotion";

const CATEGORIES = [
  {
    title: "HVAC",
    body: "Furnaces, AC condensers, heat pumps & ductless installs",
    image: "/assets/trades/hvac.jpg",
    alt: "Technician checking gauges on an outdoor air conditioner",
    focus: "center",
  },
  {
    title: "Plumbing",
    body: "Water heaters, leaks, repipes & fixture replacements",
    image: "/assets/trades/plumbing.jpg",
    alt: "Plumber tightening a supply line under a kitchen sink",
    focus: "center",
  },
  {
    title: "Roofing",
    body: "Storm damage, shingle wear, flashing & full replacements",
    image: "/assets/trades/roofing.jpg",
    alt: "Roofer setting a shingle on a dark roof",
    focus: "center",
  },
  {
    title: "Fence & Gate Pros",
    body: "Privacy, vinyl, chain link & custom gate installs",
    image: "/assets/trades/fence.jpg",
    alt: "Contractor fastening a cedar privacy fence",
    focus: "center",
  },
  {
    title: "Auto Detailing",
    body: "Paint correction, ceramic coating & interior restorations",
    image: "/assets/trades/auto-body.jpg",
    alt: "Detailer polishing a deep green car door",
    focus: "center",
  },
  {
    title: "Home Services",
    body: "Electrical, garage doors, remodeling & general trades",
    image: "/assets/trades/home-services.jpg",
    alt: "Electrician reading a meter beside an open residential panel",
    focus: "center",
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
                  <img
                    src={item.image}
                    alt={item.alt}
                    width={960}
                    height={1280}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: item.focus }}
                  />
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
          <RouteLink className="btn btn-light" href={DEMO_BOOKING_URL}>
            Book a Demo <span aria-hidden="true">→</span>
          </RouteLink>
        </div>
      </div>
    </section>
  );
}
