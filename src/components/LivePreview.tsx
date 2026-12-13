import { MockCall } from "./MockCall";
import { Reveal } from "./Reveal";

export function LivePreview() {
  return (
    <section className="band intake-band" id="intake" aria-labelledby="intake-heading" data-testid="intake">
      <div className="wrap intake-grid">
        <Reveal className="intake-copy">
          <p className="eyebrow">02 / The call</p>
          <h2 id="intake-heading">
            A real sample.
            <br />
            <em>Press play.</em>
          </h2>
          <p className="lede">
            This is the sample HVAC call that already lived on this page, with the original voice clips. The
            customer shows a unit that stopped spinning. The agent reads the frost, prices the work, and waits for
            the owner before anything is sent.
          </p>
          <ul className="quiet-list">
            <li>Voice stays off until you turn it on.</li>
            <li>The line items and the $485–$620 range are an illustration, not a customer’s invoice.</li>
            <li>Approve the quote yourself. The messenger does not send it first.</li>
          </ul>
        </Reveal>
        <div className="intake-demo">
          <MockCall />
        </div>
      </div>
    </section>
  );
}
