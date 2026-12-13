import { PopHeading } from "./PopHeading";
import { Reveal } from "./Reveal";

const TRADES = ["HVAC", "Plumbing", "Roofing", "Auto Detailing", "Home Services"];

const POINTS = [
  { n: "24/7", l: "Lead capture", s: "The phone can answer when the shop cannot." },
  { n: "0", l: "Look-only rolls", s: "The aim is a quote before the van leaves." },
  { n: "1", l: "Package", s: "Intake, desk, quote, and follow-up." },
];

export function Why() {
  return (
    <section className="band why" id="why" aria-labelledby="why-heading" data-testid="why">
      <div className="wrap why-grid">
        <Reveal>
          <div className="why-panel">
            <p className="eyebrow">For the truck</p>
            <p className="why-quote">
              The van should roll for the job. <em>Not for a look.</em>
            </p>
            <ul className="trade-row">
              {TRADES.map((trade) => (
                <li key={trade}>{trade}</li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal>
          <p className="eyebrow">03 / The shop</p>
          <PopHeading
            id="why-heading"
            lines={[{ text: "Built for shops" }, { text: "that still drive out to look.", italic: true }]}
          />
          <p className="lede">
            A homeowner describes a noise. Someone drives across town. The diagnosis takes ten minutes and the truck
            was never the right first tool. Jet is for HVAC, plumbing, roofing, auto detailing, and home services
            that want that first look on camera.
          </p>
          <p className="lede">
            The customer opens your link, or the same link already sitting on a Wix, GoDaddy, WordPress, Squarespace,
            or custom site. They point the camera. The quote is checked against your pricebook and held until you
            approve it. If they call instead, the receptionist can pick up after hours.
          </p>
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
        </Reveal>
      </div>
    </section>
  );
}
