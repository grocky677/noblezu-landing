import { useEffect, useId, useState } from "react";
import { PopHeading } from "./PopHeading";

const ASKS = [
  {
    id: "trip",
    q: "What does an unpaid estimate trip take off the board?",
    lead: "The drive-out is the part that never gets billed.",
    body: "A tech rolls out to look, then leaves without the job. Jet’s visual intake is meant to replace that first look: the customer shows the unit on a live call, and the quote is drafted before anyone starts the van.",
    mark: "before anyone starts the van",
  },
  {
    id: "after",
    q: "What happens to a lead at 9:40 p.m.?",
    lead: "The call does not have to wait on a voicemail.",
    body: "The AI receptionist can answer, qualify, and book while the office is closed. After-hours work is the lead that used to sit until morning.",
    mark: "After-hours work",
  },
  {
    id: "speed",
    q: "How does a video walkthrough change the quote?",
    lead: "The sample on this page prices the frost before the hang-up.",
    body: "Quoting from the walkthrough, instead of from a second visit, is the point. Shops describe that as moving about three times faster. That phrase describes the flow. It is not a measured result from a named customer.",
    mark: "about three times faster",
  },
  {
    id: "price",
    q: "How is the package priced?",
    lead: "Custom pricing, tailored to the business.",
    body: "The number depends on the trade, the call volume, and the setup. It is confirmed on a demo, not printed on this site. The package still includes the FaceTime agent, the owner desk, quoting, and follow-up.",
    mark: "Custom pricing",
  },
] as const;

function Answer({ item }: { item: (typeof ASKS)[number] }) {
  const inLead = item.lead.includes(item.mark);
  return (
    <p>
      <strong>{inLead ? highlight(item.lead, item.mark) : item.lead}</strong>{" "}
      {inLead ? item.body : highlight(item.body, item.mark)}
    </p>
  );
}

function highlight(text: string, phrase: string) {
  const index = text.indexOf(phrase);
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{phrase}</mark>
      {text.slice(index + phrase.length)}
    </>
  );
}

export function Numbers() {
  const [open, setOpen] = useState<string | null>(null);
  const baseId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section className="band numbers" id="numbers" aria-labelledby="numbers-heading" data-testid="numbers">
      <div className="wrap numbers-grid">
        <div>
          <p className="eyebrow">The numbers</p>
          <PopHeading
            id="numbers-heading"
            lines={[{ text: "Ask what" }, { text: "the numbers say.", italic: true }]}
          />
          <p className="lede">
            These are plain-English descriptions of the work. They are not a named customer’s results, and the quote
            in the sample call is an illustration.
          </p>
        </div>
        <div className="ask-list">
          {ASKS.map((item) => {
            const expanded = open === item.id;
            const panelId = `${baseId}-${item.id}`;
            return (
              <article key={item.id} className={expanded ? "ask is-open" : "ask"}>
                <div className="ask-row">
                  <h3>{item.q}</h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpen(expanded ? null : item.id)}
                  >
                    <span>{expanded ? "Close" : "Ask"}</span>
                    <span className="ask-plus" aria-hidden="true">
                      {expanded ? "–" : "+"}
                    </span>
                  </button>
                </div>
                <div id={panelId} className="ask-panel" aria-hidden={expanded ? undefined : true} role="region">
                  <div className="ask-panel-inner">
                    <Answer item={item} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
