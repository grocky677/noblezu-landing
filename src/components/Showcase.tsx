import { useState } from "react";
import { GravityWell } from "./GravityWell";
import { PopHeading } from "./PopHeading";
import { RouteLink } from "../router";

const ROWS = [
  {
    id: "01",
    title: "AI FaceTime Agent",
    body: "Live visual walkthrough link for your website",
    tag: "LIVE INTAKE",
  },
  {
    id: "02",
    title: "Owner Dashboard",
    body: "Calls, videos, bookings & quotes in one desk",
    tag: "COMMAND DESK",
  },
  {
    id: "03",
    title: "AI Quoting Agent",
    body: "Instant estimates built on your own pricing",
    tag: "SMART QUOTES",
  },
  {
    id: "04",
    title: "AI Lead Messenger",
    body: "Automated lead outreach & follow-up",
    tag: "24/7 FOLLOW-UP",
  },
] as const;

function Preview({ id }: { id: (typeof ROWS)[number]["id"] }) {
  if (id === "01") {
    return (
      <div className="preview-ui preview-call">
        <img src="/furnace.jpg" alt="" />
        <span className="preview-reticle" />
        <p className="preview-live">Live</p>
        <p className="preview-caption">Homeowner camera · furnace</p>
      </div>
    );
  }
  if (id === "02") {
    return (
      <div className="preview-ui preview-desk">
        <p>Today</p>
        <ul>
          <li><span>Calls</span><b>12</b></li>
          <li><span>Walkthroughs</span><b>7</b></li>
          <li><span>Booked</span><b>4</b></li>
          <li><span>Waiting on you</span><b>2</b></li>
        </ul>
      </div>
    );
  }
  if (id === "03") {
    return (
      <div className="preview-ui preview-quote">
        <p>From your pricebook</p>
        <ul>
          <li><span>Capacitor</span><span>Your rate</span></li>
          <li><span>Fan motor</span><span>Your rate</span></li>
          <li><span>Labor</span><span>Your rate</span></li>
        </ul>
        <p className="preview-hold">Held for your approval</p>
      </div>
    );
  }
  return (
    <div className="preview-ui preview-msg">
      <p className="bubble-out">Quote approved. Reply to book a time.</p>
      <p className="bubble-in">Thursday after 2 works.</p>
      <p className="preview-hold">Follow-up sent · delivered</p>
    </div>
  );
}

export function Showcase() {
  const [active, setActive] = useState(0);
  const row = ROWS[active];

  return (
    <section className="well-section showcase-section" id="overview" data-testid="hero">
      <GravityWell />
      <div className="wrap showcase-grid">
        <div className="showcase-copy">
          <p className="eyebrow">Visual intake for the trades</p>
          <PopHeading
            as="h1"
            lines={[
              { text: "See the job." },
              { text: "Run the desk.", italic: true },
            ]}
          />
          <p className="lede">
            Jet captures a live visual intake, prices the work from your book, and follows up after you approve it.
            Built for HVAC, plumbing, roofing, auto detailing, and home services.
          </p>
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
        </div>
        <div className="showcase-stage">
          <article className="preview-card" key={row.id}>
            <Preview id={row.id} />
            <div className="preview-meta">
              <p className="index-tag">{row.tag}</p>
              <h2>{row.title}</h2>
              <p>{row.body}</p>
              <RouteLink className="btn btn-dark" href="/demo">
                Book a Demo <span aria-hidden="true">→</span>
              </RouteLink>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
