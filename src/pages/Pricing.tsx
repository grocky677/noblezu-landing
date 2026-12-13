import { Accordion } from "../components/Accordion";
import { COMPARISON, FLAGSHIP_PRICE, PLANS } from "../offer";
import { RouteLink } from "../router";

const FAQ = [
  {
    id: "only-link",
    q: "Can I start with only the AI FaceTime link?",
    a: "Yes. The link is hosted for you. It also drops onto Wix, GoDaddy, WordPress, Squarespace, or a custom site as one line. You do not have to remodel the website, and you do not have to buy the suite to try the intake.",
  },
  {
    id: "published",
    q: "Why is $5,000 the only figure on the page?",
    a: `${FLAGSHIP_PRICE} is the published flagship: live visual intake, AI quoting, and the approved lead messenger. The standalone link, the receptionist, the owner dashboard, and a custom site do not have a second public price. Those are confirmed in writing after the demo.`,
  },
  {
    id: "monthly",
    q: "Is that a monthly fee?",
    a: "No monthly price is published here. Scope, price, and the start date live in the onboarding agreement, not in a checkout on this site.",
  },
  {
    id: "bill",
    q: "How do you bill?",
    a: "Once an agreement is signed, Noblezu can take a card or send a wire and an invoice. This page does not invent a deposit schedule.",
  },
  {
    id: "embed",
    q: "Will the link work on the site I already paid for?",
    a: "That is the point of the standalone link. If the current site can hold one embed, or if you would rather text customers a hosted link, you can start there.",
  },
];

export function Pricing() {
  return (
    <article className="page" data-testid="pricing-page">
      <header className="band page-hero">
        <div className="wrap">
          <p className="eyebrow">Pricing</p>
          <h1>
            Start with the link.
            <br />
            <em>Know what you are adding.</em>
          </h1>
          <p className="lede">
            The modular path is the product. Use the AI FaceTime link on the website you already have, or add the
            Growth Suite and, later, a custom site. The only published price is the {FLAGSHIP_PRICE} flagship.
          </p>
        </div>
      </header>

      <section className="band" aria-labelledby="plans-detail-heading">
        <div className="wrap">
          <h2 id="plans-detail-heading" className="sr-only">
            Plans
          </h2>
          <div className="plan-grid plan-grid-static">
            {PLANS.map((plan) => (
              <article key={plan.id} className={plan.id === "suite" ? "plan is-active" : "plan"}>
                <p className="plan-kicker">{plan.kicker}</p>
                <p className="plan-figure">
                  {plan.figure}
                  <span>{plan.figureLabel}</span>
                </p>
                <h3>{plan.title}</h3>
                <ul>
                  {plan.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <p className="plan-price">
                  <strong>{plan.price}</strong>
                  {plan.priceNote}
                </p>
                <RouteLink className={plan.id === "suite" ? "btn btn-light" : "btn btn-dark"} href={plan.href}>
                  Book a Demo <span aria-hidden="true">→</span>
                </RouteLink>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band compare-band" aria-labelledby="compare-heading">
        <div className="wrap">
          <h2 id="compare-heading">
            What each plan <em>actually includes.</em>
          </h2>
          <p className="table-hint">On a small screen, swipe the table sideways to see every plan.</p>
          <div className="table-scroll">
            <table className="compare">
              <caption className="sr-only">Comparison of the AI FaceTime Link, Growth Suite, and full operations</caption>
              <thead>
                <tr>
                  <th scope="col">Included</th>
                  <th scope="col">AI FaceTime Link</th>
                  <th scope="col">Growth Suite</th>
                  <th scope="col">Full operations</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {row.cells.map((cell, index) => (
                      <td key={`${row.label}-${index}`}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <aside className="billing-note">
            <h3>Card, wire, or invoice</h3>
            <p>
              There is no checkout on this site. After you book a demo and sign an onboarding agreement, Noblezu can
              bill by card or by wire and invoice. We do not publish a deposit or a monthly fee here. The{" "}
              {FLAGSHIP_PRICE} flagship covers live visual intake, AI quoting, and the approved lead messenger.
              Anything beyond that core is priced in the agreement.
            </p>
          </aside>
        </div>
      </section>

      <section className="band" aria-labelledby="price-faq-heading">
        <div className="wrap faq-grid">
          <h2 id="price-faq-heading">
            Pricing <em>questions.</em>
          </h2>
          <Accordion items={FAQ} label="Pricing questions" />
        </div>
      </section>

      <section className="band band-dark page-close">
        <div className="wrap">
          <h2>
            Bring the site you have.
            <br />
            <em>We will open the link live.</em>
          </h2>
          <RouteLink className="btn btn-light" href="/demo">
            Book a Demo <span aria-hidden="true">→</span>
          </RouteLink>
        </div>
      </section>
    </article>
  );
}
