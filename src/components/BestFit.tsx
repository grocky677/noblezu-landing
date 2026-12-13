import { useEffect, useRef, useState } from "react";
import { GravityWell } from "./GravityWell";
import { useReducedMotion } from "../useReducedMotion";

const CATEGORIES = [
  { title: "HVAC", body: "Furnaces, AC condensers, heat pumps & ductless installs" },
  { title: "Plumbing", body: "Water heaters, leaks, repipes & fixture replacements" },
  { title: "Roofing", body: "Storm damage, shingle wear, flashing & full replacements" },
  { title: "Auto Detailing", body: "Paint correction, ceramic coating & interior restorations" },
  { title: "Home Services", body: "Electrical, garage doors, remodeling & general trades" },
] as const;

export function BestFit() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setShown(true);
      return;
    }
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const target = node.querySelector(".best-fit-track") ?? node;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.22, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <section className="best-fit" id="best-fit" ref={sectionRef} aria-labelledby="best-fit-heading" data-testid="best-fit">
      <div className="best-fit-pin">
        <GravityWell />
        <div className="wrap best-fit-copy">
          <p className="eyebrow">Industries</p>
          <h2 id="best-fit-heading" className="best-fit-title">
            BEST FIT FOR
          </h2>
        </div>
        <div className="best-fit-viewport">
          <div className={shown ? "best-fit-track is-in" : "best-fit-track"}>
            {CATEGORIES.map((item) => (
              <article key={item.title} className="best-fit-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
