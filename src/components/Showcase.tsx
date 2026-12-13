import { GravityWell } from "./GravityWell";
import { MockCall } from "./MockCall";

export function Showcase() {
  return (
    <section className="well-section hero-call" id="overview" data-testid="hero">
      <GravityWell />
      <div className="wrap hero-call-inner">
        <div className="hero-call-copy">
          <p className="eyebrow">Visual intake for the trades</p>
          <h1 className="hero-display">
            <span className="hero-line">Jet — The Virtual Agent</span>
            <span className="hero-line">+ AI Estimate.</span>
          </h1>
          <p className="lede hero-lede">
            Jet captures a live visual intake, prices the work from your book, and follows up after you approve it.
            Built for HVAC, plumbing, roofing, auto detailing, and home services.
          </p>
        </div>
        <div className="hero-call-player">
          <MockCall />
        </div>
      </div>
    </section>
  );
}
