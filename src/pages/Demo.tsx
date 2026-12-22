import { useEffect } from "react";
import { PopHeading } from "../components/PopHeading";
import { DEMO_BOOKING_URL } from "../site";

export function Demo() {
  useEffect(() => {
    window.location.replace(DEMO_BOOKING_URL);
  }, []);

  return (
    <article className="page" data-testid="demo-page">
      <div className="band page-hero">
        <div className="wrap">
          <p className="eyebrow">Book a demo</p>
          <PopHeading
            as="h1"
            srLabel="Jet AI."
            lines={[{ text: "Book Your 15-Minute" }, { text: "Live Demo.", italic: true }]}
          />
          <p className="lede">
            Opening the live calendar. If it does not open, use the button below.
          </p>
          <div className="hero-actions">
            <a className="btn btn-dark" href={DEMO_BOOKING_URL}>
              Book Your 15-Minute Live Demo <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
