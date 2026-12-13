import { GravityWell } from "./GravityWell";
import { PopBlock, PopHeading } from "./PopHeading";
import { RouteLink } from "../router";

const INCLUDED = [
  {
    n: "01",
    title: "AI FaceTime Agent + Website Link",
    body: "A hosted link and a one-line button or embed for the website you already have.",
  },
  {
    n: "02",
    title: "Owner Dashboard",
    body: "Calls, video walkthroughs, bookings, quotes, and leads in one desk.",
  },
  {
    n: "03",
    title: "AI Quoting Agent",
    body: "Instant estimates built from your business’s own pricing, held until you approve them.",
  },
  {
    n: "04",
    title: "AI Lead Messenger & Automated Follow-Up",
    body: "Approved lead messaging and follow-up after you say the quote can go out.",
  },
] as const;

export function Package({ id = "services", heading = "h2" }: { id?: string; heading?: "h1" | "h2" }) {
  return (
    <section className="well-section package-section" id={id} aria-labelledby="package-heading" data-testid="plans">
      <GravityWell />
      <div className="wrap package-layout">
        <PopBlock>
          <p className="eyebrow">One package</p>
          <PopHeading
            as={heading}
            id="package-heading"
            lines={[
              { text: "Custom pricing." },
              { text: "Tailored to your business.", italic: true },
            ]}
          />
          <p className="lede">
            Pricing depends on the trade, the call volume, and how the desk is set up. There is one all-in package.
            The number is confirmed with you on a demo, not printed here.
          </p>
          <div className="hero-actions">
            <RouteLink className="btn btn-dark" href="/demo">
              Book a Demo <span aria-hidden="true">→</span>
            </RouteLink>
            <RouteLink className="btn btn-ghost" href="/demo">
              Get Started <span aria-hidden="true">→</span>
            </RouteLink>
          </div>
        </PopBlock>
        <ol className="package-list">
          {INCLUDED.map((item) => (
            <li key={item.n}>
              <span>{item.n}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
