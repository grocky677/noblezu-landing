import { useState, type ReactNode } from "react";

export type AccordionItem = {
  id: string;
  q: string;
  a: ReactNode;
};

type Props = {
  items: readonly AccordionItem[];
  label: string;
};

export function Accordion({ items, label }: Props) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="accordion" role="list" aria-label={label}>
      {items.map((item) => {
        const expanded = open === item.id;
        const panelId = `${item.id}-panel`;
        const buttonId = `${item.id}-button`;
        return (
          <div key={item.id} className={expanded ? "faq-item is-open" : "faq-item"} role="listitem">
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setOpen(expanded ? null : item.id)}
              >
                <span>{item.q}</span>
                <span className="faq-mark" aria-hidden="true">
                  {expanded ? "–" : "+"}
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              aria-hidden={expanded ? undefined : true}
              className="faq-panel"
            >
              <div className="faq-panel-inner">{typeof item.a === "string" ? <p>{item.a}</p> : item.a}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
