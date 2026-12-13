import { Accordion } from "./Accordion";
import { PopHeading } from "./PopHeading";

const ITEMS = [
  {
    id: "remodel",
    q: "Do I have to rebuild my website?",
    a: "No. The AI FaceTime link is hosted for you. Send the link itself, or paste one line on the site you already have — Wix, GoDaddy, WordPress, Squarespace, or a custom build.",
  },
  {
    id: "facetime",
    q: "What does FaceTime mean here?",
    a: "A live video call in the browser. The word describes that kind of call. It is not an Apple product, and the name belongs to its owner.",
  },
  {
    id: "approve",
    q: "Who approves a quote before the customer sees it?",
    a: "You do. The quoting agent drafts from your pricebook. The lead messenger sends the quote and the booking note only after that owner approval is recorded.",
  },
  {
    id: "trades",
    q: "Which trades is this for?",
    a: "HVAC, plumbing, roofing, auto detailing, and other home services where a live look changes the price. If the work is dangerous to diagnose on a call, the intake should say so and stop.",
  },
  {
    id: "demo",
    q: "What happens on the 15-minute demo?",
    a: "We open the visual intake live, run a sample look together, and show a quote waiting at the approval gate. Then we map the link, the suite, or the full site to the way the shop works today.",
  },
  {
    id: "fee",
    q: "Is a monthly fee printed on this site?",
    a: "No fee is printed here. Jet’s price is tailored to the trade, the call volume, and the setup, and it is confirmed in the onboarding agreement after the demo.",
  },
  {
    id: "safety",
    q: "What if someone reports gas, smoke, or sparking?",
    a: "These tools are not an emergency service and not a licensed technician. A reported gas smell, smoke, or sparking should end with the person leaving the area and contacting local emergency services.",
  },
];

export function Faq() {
  return (
    <section className="band faq" id="questions" aria-labelledby="faq-heading" data-testid="faq">
      <div className="wrap faq-grid">
        <div>
          <p className="eyebrow">05 / Questions</p>
          <PopHeading id="faq-heading" lines={[{ text: "Before" }, { text: "you book.", italic: true }]} />
        </div>
        <Accordion items={ITEMS} label="Questions before you book" />
      </div>
    </section>
  );
}
