import { useRef } from "react";
import { RouteLink } from "../router";
import { useStageMotion } from "../useStageMotion";

const CARDS = [
  { place: "c1", depth: "1.15", k: "The phone", n: "24/7", s: "Answered when the office is closed" },
  { place: "c2", depth: "0.8", k: "The look", n: "Live", s: "Camera intake before a truck rolls" },
  { place: "c3", depth: "1.25", k: "Sample quote", n: "$485–620", s: "Illustrated HVAC call on this page" },
  { place: "c4", depth: "0.7", k: "Flagship", n: "$5,000", s: "Intake, quoting, approved messenger" },
] as const;

function IntakeStill() {
  return (
    <svg className="still" viewBox="0 0 400 520" role="img" aria-label="Illustrated outdoor condenser with frost on the line. A sample, not a customer photo.">
      <rect width="400" height="520" fill="#E7E1D4" />
      <circle cx="318" cy="86" r="54" fill="#F4E7C4" />
      <ellipse cx="200" cy="448" rx="132" ry="16" fill="#D9D0C2" />
      <path d="M86 392c28-18 62-28 114-28s86 10 114 28" fill="none" stroke="#C9BBA6" strokeWidth="1.2" />
      <rect x="132" y="186" width="136" height="176" rx="10" fill="#F7F4EE" stroke="#1C1915" strokeWidth="1.6" />
      <circle cx="200" cy="186" r="58" fill="#F7F4EE" stroke="#1C1915" strokeWidth="1.6" />
      <circle cx="200" cy="186" r="36" fill="none" stroke="#1C1915" strokeWidth="1" />
      <circle cx="200" cy="186" r="6" fill="#1C1915" />
      <path d="M200 154v64M168 186h64M178 164l44 44M222 164l-44 44" fill="none" stroke="#1C1915" strokeWidth="1" />
      <g fill="none" stroke="#1C1915" strokeWidth="1.1">
        <path d="M148 230h104M148 252h104M148 274h104M148 296h104M148 318h104M148 340h104" />
      </g>
      <rect x="186" y="348" width="28" height="14" rx="2" fill="#1C1915" />
      <path d="M268 268c28 2 42 28 46 62" fill="none" stroke="#8E97A4" strokeWidth="5" strokeLinecap="round" />
      <g fill="#F7F4EE" stroke="#8E97A4" strokeWidth="1">
        <circle cx="286" cy="286" r="3.2" />
        <circle cx="298" cy="304" r="2.6" />
        <circle cx="306" cy="322" r="3" />
        <circle cx="312" cy="342" r="2.4" />
      </g>
      <g fill="none" stroke="#1C1915" strokeWidth="1.4">
        <path d="M28 28h28M28 28v28M372 28h-28M372 28v28M28 492h28M28 492v-28M372 492h-28M372 492v-28" />
      </g>
      <text x="32" y="64" fill="#1C1915" fontFamily="sans-serif" fontSize="11" letterSpacing="1.8">
        LIVE INTAKE
      </text>
    </svg>
  );
}

export function Hero() {
  const stageRef = useRef<HTMLDivElement>(null);
  useStageMotion(stageRef);

  return (
    <section className="hero" id="overview" data-testid="hero">
      <div className="wrap hero-copy">
        <p className="eyebrow">Visual intake, quotes, and the phone</p>
        <h1>
          See the job.
          <br />
          <em>Price it live.</em>
        </h1>
        <p className="lede">
          Noblezu captures a live visual intake, turns what the camera sees into a quote from your pricebook, and
          answers calls at any hour. Built for HVAC, plumbing, roofing, auto detailing, and home services. Start with
          a link on the website you already have.
        </p>
        <div className="hero-actions">
          <RouteLink className="btn btn-dark" href="/demo">
            Book a Demo <span aria-hidden="true">→</span>
          </RouteLink>
          <a className="text-link" href="#intake">
            See the intake
          </a>
        </div>
      </div>
      <div className="wrap hero-stage" ref={stageRef}>
        <div className="hero-frame" data-zoom>
          <IntakeStill />
          <p className="frame-caption">Sample intake · not a customer photo</p>
        </div>
        {CARDS.map((card) => (
          <aside key={card.place} className={`float-card ${card.place}`} data-depth={card.depth}>
            <p className="glass-k">{card.k}</p>
            <p className="glass-n">{card.n}</p>
            <p className="glass-s">{card.s}</p>
          </aside>
        ))}
      </div>
    </section>
  );
}
