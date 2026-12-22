import { useRef } from "react";
import { PopHeading } from "./PopHeading";
import { RouteLink } from "../router";
import { DEMO_BOOKING_URL } from "../site";
import { useStageMotion } from "../useStageMotion";

const CARDS = [
  { place: "k1", depth: "1.1", k: "The phone", n: "24/7", s: "Still answered" },
  { place: "k2", depth: "0.75", k: "The link", n: "1 line", s: "On the site you have" },
  { place: "k3", depth: "1.2", k: "The aim", n: "0", s: "Look-only truck rolls" },
  { place: "k4", depth: "0.85", k: "The desk", n: "1", s: "Package, tailored to you" },
];

export function Close() {
  const stageRef = useRef<HTMLElement>(null);
  useStageMotion(stageRef);

  return (
    <section className="band band-dark close-band" id="close" ref={stageRef} aria-labelledby="close-heading" data-testid="close">
      {CARDS.map((card) => (
        <aside key={card.place} className={`float-card float-dark ${card.place}`} data-depth={card.depth}>
          <p className="glass-k">{card.k}</p>
          <p className="glass-n">{card.n}</p>
          <p className="glass-s">{card.s}</p>
        </aside>
      ))}
      <div className="wrap close-copy">
        <p className="eyebrow eyebrow-light">The next call</p>
        <PopHeading
          id="close-heading"
          lines={[{ text: "Stop rolling out" }, { text: "just to look.", italic: true }]}
        />
        <p className="lede lede-light">
          Fifteen minutes. We open the visual intake live, show a quote waiting for your approval, and tell you
          whether you only need the link.
        </p>
        <div className="hero-actions">
          <RouteLink className="btn btn-light" href={DEMO_BOOKING_URL}>
            Book a Demo <span aria-hidden="true">→</span>
          </RouteLink>
          <RouteLink className="btn btn-ghost-light" href={DEMO_BOOKING_URL}>
            Work With Us <span aria-hidden="true">→</span>
          </RouteLink>
        </div>
      </div>
    </section>
  );
}
