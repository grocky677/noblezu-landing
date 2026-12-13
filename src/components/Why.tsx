import { useEffect, useRef, useState } from "react";
import { PopHeading } from "./PopHeading";
import { Reveal } from "./Reveal";
import { useReducedMotion } from "../useReducedMotion";

const TRADES = ["HVAC", "Plumbing", "Roofing", "Auto Detailing", "Home Services"];

const SENTENCES = [
  "A homeowner describes a noise. Someone still drives across town.",
  "The diagnosis takes ten minutes, and the truck was never the right first tool.",
  "They open your link, point the camera, and Jet prices the job from your book.",
  "The quote stays held until you approve it. Then the message goes out.",
] as const;

const POINTS = [
  { n: "24/7", l: "Lead capture", s: "The phone can answer when the shop cannot." },
  { n: "0", l: "Look-only rolls", s: "The aim is a quote before the van leaves." },
  { n: "1", l: "Package", s: "Intake, desk, quote, and follow-up." },
];

function SentenceStack() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setShown(true);
      return;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <div ref={ref} className={shown ? "sentence-stack is-in" : "sentence-stack"}>
      {SENTENCES.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
    </div>
  );
}

export function Why() {
  return (
    <section className="band why" id="why" aria-labelledby="why-heading" data-testid="why">
      <div className="wrap why-grid">
        <Reveal>
          <div className="why-panel">
            <p className="eyebrow">For the truck</p>
            <ul className="trade-row">
              {TRADES.map((trade) => (
                <li key={trade}>{trade}</li>
              ))}
            </ul>
          </div>
        </Reveal>
        <div>
          <p className="eyebrow">03 / The shop</p>
          <PopHeading
            id="why-heading"
            className="impact-display"
            lines={[{ text: "Stop sending trucks just to look.", italic: true }]}
          />
          <SentenceStack />
          <dl className="stat-row">
            {POINTS.map((point) => (
              <div key={point.l}>
                <dt>
                  <span className="stat-n">{point.n}</span>
                  {point.l}
                </dt>
                <dd>{point.s}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
