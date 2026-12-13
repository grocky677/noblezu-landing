import { useEffect, useRef, useState } from "react";
import { PLANS } from "../offer";
import { RouteLink } from "../router";
import { useReducedMotion } from "../useReducedMotion";

export function Plans() {
  const sectionRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const reduced = useReducedMotion();
  const [scrollActive, setScrollActive] = useState(1);
  const [pointerActive, setPointerActive] = useState<number | null>(null);
  const active = pointerActive ?? scrollActive;

  useEffect(() => {
    if (reduced) {
      setScrollActive(1);
      return;
    }
    const onScroll = () => {
      const section = sectionRef.current;
      if (!section) return;
      const wide = window.matchMedia("(min-width: 960px)").matches;
      if (wide) {
        const rect = section.getBoundingClientRect();
        const total = Math.max(rect.height - window.innerHeight, 1);
        const passed = Math.min(Math.max(-rect.top, 0), total);
        const progress = passed / total;
        const next = progress < 0.26 ? 0 : progress > 0.74 ? 2 : 1;
        setScrollActive((current) => (current === next ? current : next));
        return;
      }
      const mid = window.innerHeight * 0.52;
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      itemRefs.current.forEach((node, index) => {
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const dist = Math.abs(rect.top + rect.height / 2 - mid);
        if (dist < bestDist) {
          bestDist = dist;
          best = index;
        }
      });
      setScrollActive((current) => (current === best ? current : best));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced]);

  return (
    <section className="band plans" id="services" ref={sectionRef} aria-labelledby="plans-heading" data-testid="plans">
      <div className="plans-pin">
        <div className="wrap">
          <p className="eyebrow">06 / The plans</p>
          <h2 id="plans-heading">
            Start with the link.
            <br />
            <em>Add the rest.</em>
          </h2>
          <p className="lede plans-lede">
            Scroll and the navy card steps forward: the link, then the Growth Suite, then the full site. The
            published core of the suite is the $5,000 flagship. The link alone, and the full site, are scoped on a
            demo.
          </p>
          <div className="plan-grid">
            {PLANS.map((plan, index) => {
              const on = index === active;
              return (
                <article
                  key={plan.id}
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  className={on ? "plan is-active" : "plan"}
                  onMouseEnter={() => setPointerActive(index)}
                  onMouseLeave={() => setPointerActive(null)}
                  onFocus={() => setPointerActive(index)}
                  onBlur={(event) => {
                    const next = event.relatedTarget;
                    if (next instanceof Node && event.currentTarget.contains(next)) return;
                    setPointerActive(null);
                  }}
                >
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
                  <RouteLink className={on ? "btn btn-light" : "btn btn-dark"} href={plan.href}>
                    Book this path <span aria-hidden="true">→</span>
                  </RouteLink>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
