import { Accordion } from "../components/Accordion";
import { Package } from "../components/Package";
import { PopHeading } from "../components/PopHeading";
import { RouteLink } from "../router";
import { DEMO_BOOKING_URL } from "../site";

const FAQ = [
  {
    id: "included",
    q: "What is in the package?",
    a: "One desk, in this order: the AI Video Agent, the quoting agent that builds the estimate from the call, the lead messenger that sends quotes and books after you approve, and the owner dashboard for the calendar, calls, walkthroughs, and bookings. Nothing on this page is sold as a separate tier.",
  },
  {
    id: "price",
    q: "Why isn’t a dollar amount listed?",
    a: "The price is tailored to the trade, the call volume, and the setup. We confirm it with you on a demo and in the onboarding agreement. This site does not publish a fixed fee.",
  },
  {
    id: "bill",
    q: "How do you bill?",
    a: "Once an agreement is signed, Jet can take a card or send a wire and an invoice. This page does not invent a deposit schedule.",
  },
  {
    id: "embed",
    q: "Will the link work on the site I already have?",
    a: "Yes. The FaceTime agent is a hosted link, and it can also sit on Wix, GoDaddy, WordPress, Squarespace, or a custom site as one line. You do not have to remodel the website to start.",
  },
  {
    id: "monthly",
    q: "Is there a published monthly fee?",
    a: "No monthly figure is published here. Scope and price live in the agreement you sign after the demo.",
  },
];

export function Pricing() {
  return (
    <article className="page" data-testid="pricing-page">
      <Package id="pricing-offer" heading="h1" />
      <section className="band" aria-labelledby="price-faq-heading">
        <div className="wrap faq-grid">
          <PopHeading
            id="price-faq-heading"
            lines={[{ text: "Pricing" }, { text: "questions.", italic: true }]}
          />
          <Accordion items={FAQ} label="Pricing questions" />
        </div>
      </section>
      <section className="band page-close">
        <div className="wrap">
          <PopHeading
            lines={[
              { text: "Bring the site you have." },
              { text: "We will open the link live.", italic: true },
            ]}
          />
          <RouteLink className="btn btn-dark" href={DEMO_BOOKING_URL}>
            Book a Demo <span aria-hidden="true">→</span>
          </RouteLink>
        </div>
      </section>
    </article>
  );
}
