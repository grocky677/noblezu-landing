import { useState, type Ref } from "react";
import { GravityWell } from "./GravityWell";
import { LivePreview } from "./LivePreview";
import { MockCall } from "./MockCall";
import { PopHeading } from "./PopHeading";
import { RouteLink } from "../router";

const ROWS = [
  {
    id: "01",
    title: "AI Video Agent",
    body: "Live video call intake & equipment inspection",
    tag: "LIVE CALL",
  },
  {
    id: "02",
    title: "AI Quoting Agent",
    body: "Builds free itemized estimates straight from the call",
    tag: "ESTIMATE",
  },
  {
    id: "03",
    title: "AI Lead Messenger",
    body: "Sends messages, quotes & books appointments once the owner approves",
    tag: "BOOKING",
  },
  {
    id: "04",
    title: "Owner Dashboard",
    body: "Calendar, calls, walkthroughs, bookings, and approvals",
    tag: "OWNER DESK",
  },
] as const;

type Props = {
  heroRef?: Ref<HTMLElement>;
};

export function Showcase({ heroRef }: Props) {
  const [active, setActive] = useState(0);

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
            <p className="eyebrow">Visual intake for the trades</p>
            <PopHeading
              as="h1"
              className="hero-display"
              lines={[{ text: "Jet — The Virtual Agent" }, { text: "+ AI Estimate." }]}
            />
            <p className="lede hero-lede">
              Jet captures a live visual intake, prices the work from your book, and follows up after you approve it.
              Built for HVAC, plumbing, roofing, auto detailing, and home services.
            </p>
            <RouteLink className="btn btn-dark opening-cta" href="/demo">
              Book a Demo <span aria-hidden="true">→</span>
            </RouteLink>
          </div>
          <div className="index-list" role="listbox" aria-label="Jet capabilities">
            {ROWS.map((item, index) => {
              const on = index === active;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={on}
                  className={on ? "index-row is-active" : "index-row"}
                  onMouseEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onClick={() => setActive(index)}
                >
                  <span className="index-num">{item.id}</span>
                  <span>
                    <span className="index-title">{item.title}</span>
                    <span className="index-body">{item.body}</span>
                  </span>
                  <span className="index-tag">{item.tag}</span>
                </button>
              );
            })}
          </div>
          <LivePreview />
        </div>
        <div className="opening-call">
          <MockCall />
        </div>
      </div>
    </section>
  );
}
