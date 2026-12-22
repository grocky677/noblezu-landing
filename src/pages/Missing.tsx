import { RouteLink } from "../router";
import { DEMO_BOOKING_URL } from "../site";

export function Missing() {
  return (
    <article className="page" data-testid="missing-page">
      <div className="band page-hero">
        <div className="wrap">
          <p className="eyebrow">404</p>
          <h1>
            That page
            <br />
            <em>is not here.</em>
          </h1>
          <p className="lede">The intake, the prices, and the demo are on the pages below.</p>
          <div className="hero-actions">
            <RouteLink className="btn btn-dark" href="/">
              Back home <span aria-hidden="true">→</span>
            </RouteLink>
            <RouteLink className="btn btn-ghost" href={DEMO_BOOKING_URL}>
              Book a Demo
            </RouteLink>
          </div>
        </div>
      </div>
    </article>
  );
}
