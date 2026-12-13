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
  const trackRef = useRef<HTMLDivElement>(null);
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
    const target = node.querySelector(".best-fit-pin") ?? node;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [reduced]);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    if (reduced) {
      track.style.transform = "none";
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / travel));
      const mobile = window.innerWidth < 800;
      const width = window.innerWidth;
      const start = mobile ? -8 : 0;
      const end = mobile ? 0 : Math.min(width * 0.88, 1240);
      const x = start + (end - start) * progress;
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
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
          <div ref={trackRef} className={shown ? "best-fit-track is-in" : "best-fit-track"}>
            {CATEGORIES.map((item, index) => (
              <article key={item.title} className="best-fit-card" style={{ transitionDelay: `${index * 120}ms` }}>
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
