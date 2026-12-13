import { useState } from "react";
import { PopHeading } from "./PopHeading";

const CARDS = [
  {
    id: "facetime",
    num: "01",
    title: "AI FaceTime Visual Intake",
    body: "A hosted link, or one line on the website you already run. Wix, GoDaddy, WordPress, Squarespace, or custom. No remodel.",
    device: (
      <div className="device" aria-hidden="true">
        <p className="device-url">yourshop.com/intake</p>
        <p className="device-live">
          <span className="live-dot" /> Live camera
        </p>
        <p className="device-code">embed: one line</p>
        <p className="device-foot">No website remodel</p>
      </div>
    ),
  },
  {
    id: "quote",
    num: "02",
    title: "Automated Quoting & Custom Pricebook",
    body: "The quoting agent reads the intake and checks it against your book. The customer does not see a price until you approve it.",
    device: (
      <div className="device" aria-hidden="true">
        <p className="device-kicker">Pricebook</p>
        <ul>
          <li>
            <span>Run capacitor</span>
            <span>Your rate</span>
          </li>
          <li>
            <span>Fan motor</span>
            <span>Your rate</span>
          </li>
          <li>
            <span>Labor</span>
            <span>Your rate</span>
          </li>
        </ul>
        <p className="device-foot">Held for owner approval</p>
      </div>
    ),
  },
  {
    id: "phone",
    num: "03",
    title: "24/7 AI Phone Receptionist",
    body: "Answers, qualifies, and can book when the office is dark. A person is still one email away for anything the line should not decide.",
    device: (
      <div className="device" aria-hidden="true">
        <p className="device-kicker">Incoming</p>
        <p className="device-time">9:40 p.m.</p>
        <div className="wave">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <p className="device-foot">Answered · qualified · booked</p>
      </div>
    ),
  },
] as const;

export function Engine() {
  const [hot, setHot] = useState<string | null>(null);

  return (
    <section className="band band-dark engine" id="engine" aria-labelledby="engine-heading" data-testid="engine">
      <div className="wrap">
        <p className="eyebrow eyebrow-light">03 / The engine</p>
        <PopHeading
          id="engine-heading"
          lines={[
            { text: "Three parts of the call." },
            { text: "Hover one. The others step back.", italic: true },
          ]}
        />
        <div className="engine-grid" onPointerLeave={() => setHot(null)}>
          {CARDS.map((card) => {
            const dim = hot !== null && hot !== card.id;
            return (
              <article
                key={card.id}
                className={dim ? "engine-card is-dim" : hot === card.id ? "engine-card is-hot" : "engine-card"}
                onPointerEnter={() => setHot(card.id)}
              >
                <p className="engine-num">{card.num}</p>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
                {card.device}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
