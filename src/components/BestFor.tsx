import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { setFocus } from "../motion";
import { useReducedMotion } from "../useReducedMotion";

const TRADES = [
  {
    name: "HVAC",
    line: "Condensers, air handlers, the thermostat.",
    preview: "A live tilt to the fan grille. The quote waits at your approval gate.",
    focus: 0,
  },
  {
    name: "Auto Body & Cars",
    line: "Dents, paint, and the walkaround.",
    preview: "Quarter panel, close-ups, and the consented call, saved together.",
    focus: 1,
  },
  {
    name: "Plumbing",
    line: "Leaks, fixtures, and the shutoff.",
    preview: "The customer shows the leak. Your pricebook sets the cents.",
    focus: null,
  },
  {
    name: "Appliance Repair",
    line: "Washers, dryers, and the model plate.",
    preview: "Front-load door, model plate, and the error code, captured live.",
    focus: 2,
  },
  {
    name: "Roofing",
    line: "Shingles, flashing, and the slope.",
    preview: "Guided angles of the roof. Nothing is sent until you approve.",
    focus: null,
  },
  {
    name: "More trades",
    line: "Electrical, garage doors, and the visit.",
    preview: "The same four stages for any brand that shows up at the door.",
    focus: null,
  },
] as const;

const TICKER = [
  "HVAC",
  "Auto Body",
  "Car Detailing",
  "Plumbing",
  "Appliance Repair",
  "Roofing",
  "Electrical",
  "Garage Doors",
];

export function BestFor() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const cards = useRef<Array<HTMLButtonElement | null>>([]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [armed, setArmed] = useState(false);
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0 });

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (reduced) {
      setInView(true);
      return;
    }
    setArmed(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced]);

  useEffect(() => {
    if (reduced || paused || !inView) return;
    const id = window.setInterval(() => {
      setActive((value) => (value + 1) % TRADES.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [reduced, paused, inView]);

  useLayoutEffect(() => {
    const measure = () => {
      const grid = gridRef.current;
      const card = cards.current[active];
      if (!grid || !card) return;
      const gridBox = grid.getBoundingClientRect();
      const cardBox = card.getBoundingClientRect();
      setBox({
        x: cardBox.left - gridBox.left,
        y: cardBox.top - gridBox.top,
        w: cardBox.width,
        h: cardBox.height,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (gridRef.current) observer.observe(gridRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [active, inView]);

  const choose = (index: number, commitStudio: boolean) => {
    setActive(index);
    const focus = TRADES[index].focus;
    if (commitStudio && focus !== null) setFocus(focus);
  };

  const ticker = [...TICKER, ...TICKER];

  return (
    <section
      id="trades"
      ref={sectionRef}
      className="mx-auto w-full max-w-6xl px-4 pb-8 pt-4 sm:px-6"
      data-testid="best-for"
      aria-labelledby="trades-heading"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Built for</p>
          <h2 id="trades-heading" className="mt-2 font-serif text-3xl text-[#F6F1E8] sm:text-4xl">
            Who it works best for
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-[#C8BBA8]">
          The trades where a camera can see the job before a truck is dispatched.
        </p>
      </div>

      <div
        ref={gridRef}
        className={`trade-grid grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6 ${armed ? "trades-armed" : ""} ${inView ? "trades-in" : ""}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
        }}
      >
        <div
          className="trade-glow"
          aria-hidden="true"
          style={{
            transform: `translate3d(${box.x}px, ${box.y}px, 0)`,
            width: box.w,
            height: box.h,
            opacity: box.w ? 1 : 0,
          }}
        />
        {TRADES.map((trade, index) => (
          <button
            key={trade.name}
            type="button"
            ref={(node) => {
              cards.current[index] = node;
            }}
            className="trade-card"
            aria-pressed={active === index}
            onMouseEnter={() => choose(index, true)}
            onFocus={() => choose(index, true)}
            onClick={() => choose(index, true)}
          >
            <span className="text-[0.62rem] tracking-[0.22em] text-[#E6C98A]">0{index + 1}</span>
            <span className="mt-2 block font-serif text-[1.35rem] leading-none text-[#F6F1E8]">{trade.name}</span>
            <span className="mt-2 block text-xs leading-snug text-[#C8BBA8]">{trade.line}</span>
          </button>
        ))}
      </div>

      <p className="trade-preview mt-4 min-h-6 text-sm text-[#F6F1E8]" key={TRADES[active].name}>
        <span className="text-[#E6C98A]">{TRADES[active].name}. </span>
        {TRADES[active].preview}
      </p>

      <div className="marquee mt-5 border-y border-[#E6C98A]/15 py-3" aria-hidden="true">
        <div className="marquee-track text-[0.68rem] uppercase tracking-[0.28em] text-[#C8BBA8]">
          {ticker.map((item, index) => (
            <span key={`${item}-${index}`} className="inline-flex items-center gap-9">
              {item}
              <span className="text-[#C6A15B]">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
