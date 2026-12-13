import { useState } from "react";
import { GravityWell } from "./GravityWell";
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

function VideoCallPreview() {
  return (
    <div className="preview-ui preview-call">
      <img src="/furnace.jpg" alt="" />
      <span className="preview-reticle" />
      <div className="call-hud">
        <div className="call-hud-top">
          <p>Jet · Live AI Video Call</p>
          <p className="call-hud-timer">00:42</p>
        </div>
        <div className="call-hud-wave" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <p className="call-hud-pill">Inspecting furnace</p>
        <div className="call-hud-controls" aria-hidden="true">
          <span>Mute</span>
          <span>Video</span>
          <span className="is-end">End</span>
        </div>
      </div>
    </div>
  );
}

function QuotePreview() {
  return (
    <div className="preview-ui preview-quote">
      <p>Free estimate from the call</p>
      <ul>
        <li><span>Capacitor</span><span>Your rate</span></li>
        <li><span>Fan motor</span><span>Your rate</span></li>
        <li><span>Labor</span><span>Your rate</span></li>
      </ul>
      <p className="preview-hold">Held until the owner approves</p>
    </div>
  );
}

const DAYS = ["S", "M", "T", "W", "T", "F", "S"];

function DashboardPreview() {
  const cells = Array.from({ length: 28 }, (_, index) => index + 1);
  return (
    <div className="preview-ui preview-desk">
      <div className="desk-ui">
        <header className="desk-top">
          <p>Jet · Owner desk</p>
          <p>Thursday</p>
        </header>
        <div className="desk-body">
          <section className="desk-cal" aria-label="Calendar">
            <p className="desk-k">Calendar</p>
            <div className="desk-week">
              {DAYS.map((day, index) => (
                <span key={`${day}-${index}`}>{day}</span>
              ))}
            </div>
            <div className="desk-month">
              {cells.map((day) => (
                <span key={day} className={day === 12 ? "is-today" : day === 14 || day === 18 ? "is-booked" : ""}>
                  {day}
                </span>
              ))}
            </div>
          </section>
          <div className="desk-lists">
            <section>
              <p className="desk-k">Today’s Calls</p>
              <ul>
                <li><span>9:10 · Furnace no-heat</span><b>Live</b></li>
                <li><span>11:40 · Iced condenser</span><b>Done</b></li>
              </ul>
            </section>
            <section>
              <p className="desk-k">Video Walkthroughs</p>
              <ul>
                <li><span>Maple St · furnace</span><b>2:14</b></li>
                <li><span>Oak Ave · condenser</span><b>1:06</b></li>
              </ul>
            </section>
            <section>
              <p className="desk-k">Booked Appointments</p>
              <ul>
                <li><span>Thu 2:00 · Maple St</span><b>Set</b></li>
                <li><span>Fri 9:30 · Oak Ave</span><b>Set</b></li>
              </ul>
            </section>
          </div>
        </div>
        <footer className="desk-estimates">
          <div>
            <p className="desk-k">Estimates Ready to Approve</p>
            <p>Capacitor & fan motor · Maple St</p>
          </div>
          <span className="desk-approve">Approve</span>
        </footer>
      </div>
    </div>
  );
}

function MessengerPreview() {
  return (
    <div className="preview-ui preview-msg">
      <p className="bubble-out">Official quote approved. Here’s your booking link.</p>
      <p className="bubble-in">Thursday after 2 works.</p>
      <p className="preview-hold">Text sent after the owner approves</p>
    </div>
  );
}

function Preview({ id }: { id: (typeof ROWS)[number]["id"] }) {
  if (id === "01") return <VideoCallPreview />;
  if (id === "02") return <QuotePreview />;
  if (id === "03") return <MessengerPreview />;
  return <DashboardPreview />;
}

export function Showcase() {
  const [active, setActive] = useState(0);
  const row = ROWS[active];

  return (
    <section className="well-section showcase-section" id="overview" data-testid="hero">
      <GravityWell />
      <div className="wrap">
        <div className="showcase-intro">
          <p className="eyebrow">Visual intake for the trades</p>
          <PopHeading
            as="h1"
            className="hero-display"
            lines={[
              { text: "Jet — The Virtual Agent" },
              { text: "+ AI Estimate." },
            ]}
          />
          <p className="lede hero-lede">
            Jet captures a live visual intake, prices the work from your book, and follows up after you approve it.
            Built for HVAC, plumbing, roofing, auto detailing, and home services.
          </p>
        </div>
        <div className="showcase-grid">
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
      </div>
    </section>
  );
}
