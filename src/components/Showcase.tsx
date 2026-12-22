import type { Ref } from "react";
import { GravityWell } from "./GravityWell";
import { LivePreview } from "./LivePreview";
import { MockCall } from "./MockCall";
import { PopHeading } from "./PopHeading";
import { RouteLink } from "../router";
import { DEMO_BOOKING_URL } from "../site";

type Props = {
  heroRef?: Ref<HTMLElement>;
};

export function Showcase({ heroRef }: Props) {
  return (
    <section
      className="well-section showcase-section opening-hero"
      id="overview"
      data-testid="hero"
      ref={heroRef}
    >
      <GravityWell />
      <div className="wrap opening-layout">
        <div className="opening-copy">
          <div className="opening-intro">
            <p className="eyebrow hero-eyebrow">
              <span className="live-dot" aria-hidden="true" />
              Visual intake for the trades
            </p>
            <PopHeading
              as="h1"
              className="hero-display"
              srLabel="Jet AI."
              lines={[{ text: "Jet — The Virtual Agent" }, { text: "+ AI Estimate." }]}
            />
            <p className="lede hero-lede">
              Jet captures a live visual intake, prices the work from your book, and follows up after you approve it.
              Built for HVAC, plumbing, roofing, auto detailing, and home services.
            </p>
            <LivePreview />
            <RouteLink className="btn btn-dark opening-cta" href={DEMO_BOOKING_URL}>
              Book a Demo <span aria-hidden="true">→</span>
            </RouteLink>
          </div>
        </div>
        <div className="opening-call">
          <MockCall />
        </div>
      </div>
    </section>
  );
}
