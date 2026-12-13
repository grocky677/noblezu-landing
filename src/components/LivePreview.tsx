import { MockCall } from "./MockCall";
import { PopHeading } from "./PopHeading";
import { Reveal } from "./Reveal";

export function LivePreview() {
  return (
    <section className="band intake-band" id="intake" aria-labelledby="intake-heading" data-testid="intake">
      <div className="wrap intake-grid">
        <Reveal className="intake-copy">
          <p className="eyebrow">02 / The call</p>
          <PopHeading
            id="intake-heading"
            lines={[{ text: "A real sample." }, { text: "Press play.", italic: true }]}
          />
          <p className="lede">
            Jet starts with a free estimate, not an unapproved final quote. The homeowner waits while the owner
            reviews and approves the official quote from their desk. Once it is approved, Jet texts the official
            quote and a booking link straight to the homeowner’s phone.
          </p>
          <ul className="quiet-list">
            <li>First, a free estimate from the live video call.</li>
            <li>Then the owner approves the official quote from the desk.</li>
            <li>Then Jet texts the official quote and booking link. Voice stays off until you turn it on.</li>
          </ul>
        </Reveal>
        <div className="intake-demo">
          <MockCall />
        </div>
      </div>
    </section>
  );
}
