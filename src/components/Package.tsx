import { GravityWell } from "./GravityWell";
import { PopBlock, PopHeading } from "./PopHeading";
import { RouteLink } from "../router";

const INCLUDED = [
  {
    n: "01",
    title: "AI Video Agent",
    body: "Live video call intake and equipment inspection, on a hosted link or one line on the site you already have.",
  },
  {
    n: "02",
    title: "AI Quoting Agent",
    body: "Builds free itemized estimates straight from the call, using your pricing, and holds them until you approve.",
  },
  {
    n: "03",
    title: "AI Lead Messenger",
    body: "Sends messages, quotes, and books appointments once the owner approves.",
  },
  {
    n: "04",
    title: "Owner Dashboard",
    body: "Review the calendar, today’s calls, video walkthroughs, and booked appointments, then approve the estimate.",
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
            srLabel={heading === "h1" ? "Jet AI." : undefined}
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
