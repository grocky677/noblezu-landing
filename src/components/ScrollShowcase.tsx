import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../useReducedMotion";

const STAGES = [
  {
    kicker: "01",
    title: "Website video-call link",
    body: "Your customer taps a live video link on your website. There is no app to download.",
  },
  {
    kicker: "02",
    title: "FaceTime AI Visual Intake",
    body: "A live two-way walkaround answers questions, guides the camera, and saves high-resolution photos plus the full consented call.",
  },
  {
    kicker: "03",
    title: "AI Quoting Agent",
    body: "The visuals are checked against your shop pricebook. The estimate is exact to the cent, and it stops at the Owner Approval Gate.",
  },
  {
    kicker: "04",
    title: "Lead Messenger, once approved",
    body: "The moment you tap Approve, Noblezu sends the polished quote and the booking confirmation. Jobs can close while you are on a roof, or asleep.",
  },
] as const;

function weights(progress: number) {
  const centers = [0.125, 0.375, 0.625, 0.875];
  const raw = centers.map((center) => {
    const distance = Math.abs(progress - center);
    const shaped = Math.max(0, 1 - distance / 0.2);
    return shaped * shaped * (3 - 2 * shaped);
  });
  const sum = raw.reduce((total, value) => total + value, 0) || 1;
  return raw.map((value) => value / sum);
}

function StageBody({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="flex h-full flex-col justify-between pb-4 pt-8">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.22em] text-[#E6C98A]">On your website</p>
          <p className="mt-3 font-serif text-3xl leading-none text-[#F6F1E8]">Northline Comfort</p>
          <p className="mt-2 text-sm text-[#C8BBA8]">Heating and cooling · sample shop</p>
        </div>
        <div>
          <p className="text-sm leading-relaxed text-[#F6F1E8]">A live look at the system. No download.</p>
          <div className="mt-4 rounded-full bg-gradient-to-b from-[#F5E2B8] to-[#C6A15B] px-4 py-3 text-center text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#1A1408]">
            Join live video
          </div>
          <p className="mt-3 text-center text-xs text-[#C8BBA8]">About four minutes · in the browser</p>
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="flex h-full flex-col pb-4 pt-8">
        <p className="text-[0.62rem] uppercase tracking-[0.22em] text-[#E6C98A]">Visual intake</p>
        <div className="mt-3 flex flex-1 flex-col justify-end rounded-2xl border border-[#E6C98A]/25 bg-[radial-gradient(circle_at_50%_30%,rgba(198,161,91,0.18),transparent_55%),linear-gradient(180deg,#15151c,#0a0a0e)] p-3">
          <div className="mx-auto mb-6 h-16 w-16 rounded-lg border border-[#E6C98A]/40" aria-hidden="true" />
          <p className="font-serif text-xl text-[#F6F1E8]">Tilt up. Hold on the fan.</p>
        </div>
        <div className="mt-3 flex gap-2 text-[0.65rem] uppercase tracking-[0.14em] text-[#C8BBA8]">
          <span className="rounded-full border border-[#10B981]/40 px-2 py-1 text-[#10B981]">Photo 4</span>
          <span className="rounded-full border border-[#E6C98A]/30 px-2 py-1">Video consented</span>
        </div>
      </div>
    );
  }

  if (index === 2) {
    const rows = [
      ["Condenser rinse", "189.00"],
      ["Capacitor 45/5", "246.50"],
      ["Labor, diagnostic", "165.00"],
    ];
    return (
      <div className="flex h-full flex-col pb-4 pt-8">
        <p className="text-[0.62rem] uppercase tracking-[0.22em] text-[#E6C98A]">Exact quote · sample</p>
        <ul className="mt-4 space-y-2 text-sm">
          {rows.map(([label, amount]) => (
            <li key={label} className="flex justify-between gap-3 text-[#F6F1E8]">
              <span>{label}</span>
              <span className="tabular-nums text-[#E6C98A]">{amount}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-[#E6C98A]/20 pt-3 font-serif text-2xl text-[#F6F1E8]">
          <span>Total</span>
          <span className="tabular-nums">600.50</span>
        </div>
        <p className="mt-4 rounded-full border border-[#E6C98A]/40 px-3 py-2 text-center text-[0.65rem] uppercase tracking-[0.16em] text-[#F5E2B8]">
          Owner Approval Gate
        </p>
        <div className="mt-auto rounded-full bg-[#1A1408] px-4 py-3 text-center text-[0.72rem] uppercase tracking-[0.16em] text-[#E6C98A] ring-1 ring-[#C6A15B]">
          Approve
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col pb-4 pt-8">
      <p className="text-[0.62rem] uppercase tracking-[0.22em] text-[#E6C98A]">Lead Messenger</p>
      <p className="mt-1 text-xs text-[#C8BBA8]">Sent the moment you approved</p>
      <div className="mt-4 rounded-2xl rounded-tl-sm border border-[#E6C98A]/20 bg-[#12121a] p-3 text-sm leading-relaxed text-[#F6F1E8]">
        Your quote is $600.50. Tuesday at 8:30 AM is held. Reply YES to book.
      </div>
      <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[#10B981]">Delivered · just now</p>
      <p className="mt-auto text-xs leading-relaxed text-[#C8BBA8]">
        The shop can be on a job, or closed. The lead still receives the quote.
      </p>
    </div>
  );
}

function Phone({ mode, active }: { mode: "scroll" | "static"; active: number }) {
  return (
    <div className="phone" data-testid="phone">
      <div className="phone-screen">
        <div className="flex items-center justify-between px-4 pb-1 pt-3 text-[0.62rem] uppercase tracking-[0.2em] text-[#E6C98A]">
          <span>Noblezu</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="live-dot" aria-hidden="true" />
            Live
          </span>
        </div>
        <div className="relative min-h-0 flex-1">
          {STAGES.map((stage, index) => (
            <div
              key={stage.kicker}
              className={`phone-stage ${index === 0 ? "is-first" : ""}`}
              data-stage={index}
              style={mode === "static" ? { opacity: active === index ? 1 : 0 } : undefined}
              {...(mode === "static" && active !== index ? { inert: "" as const } : {})}
            >
              <StageBody index={index} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ScrollShowcase() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [spoken, setSpoken] = useState<string>(STAGES[0].title);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reduced) return;
    const stages = [...section.querySelectorAll<HTMLElement>("[data-stage]")];
    const copies = [...section.querySelectorAll<HTMLElement>("[data-copy]")];
    const bar = section.querySelector<HTMLElement>("[data-progress]");
    let frame = 0;
    let current = 0;

    const apply = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      const progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      const blend = weights(progress);
      blend.forEach((value, index) => {
        const stage = stages[index];
        const copy = copies[index];
        const visible = value > 0.45;
        if (stage) {
          stage.style.opacity = String(value);
          stage.style.transform = `translate3d(0, ${(1 - value) * 14}px, 0)`;
          if (visible) stage.removeAttribute("inert");
          else stage.setAttribute("inert", "");
        }
        if (copy) {
          copy.style.opacity = String(value);
          copy.style.transform = `translate3d(0, ${(1 - value) * 10}px, 0)`;
        }
      });
      if (bar) bar.style.transform = `scaleY(${progress})`;
      let dominant = 0;
      blend.forEach((value, index) => {
        if (value > blend[dominant]) dominant = index;
      });
      if (dominant !== current) {
        current = dominant;
        setSpoken(STAGES[dominant].title);
        setActive(dominant);
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reduced]);

  const go = (index: number) => {
    if (reduced) {
      setActive(index);
      setSpoken(STAGES[index].title);
      return;
    }
    const section = sectionRef.current;
    if (!section) return;
    const total = section.offsetHeight - window.innerHeight;
    const top = section.offsetTop + total * ((index + 0.5) / STAGES.length);
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <section
      id="system"
      ref={sectionRef}
      className={reduced ? "relative bg-[#0B0B10]" : "relative h-[420vh] bg-[#0B0B10]"}
      data-testid="showcase"
      aria-labelledby="system-heading"
    >
      <div className={reduced ? "mx-auto max-w-6xl px-4 py-16 sm:px-6" : "sticky top-0 flex h-[100svh] items-start overflow-hidden pt-20 lg:items-center lg:pt-16"}>
        <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-4 sm:px-6 lg:grid-cols-[1fr_auto] lg:gap-16">
          <div>
            <p className="eyebrow">The flagship</p>
            <h2 id="system-heading" className="mt-2 max-w-lg font-serif text-[1.7rem] leading-tight text-[#F6F1E8] sm:text-5xl">
              From the website link to a sent quote.
            </h2>
            <div className="relative mt-4 min-h-[8.25rem] sm:mt-6 sm:min-h-[9.5rem]">
              {STAGES.map((stage, index) => (
                <div key={stage.kicker} data-copy={index} className={`copy-pane ${index === 0 ? "is-first" : ""} ${reduced ? "relative" : ""}`} style={reduced ? { opacity: active === index ? 1 : 0, position: active === index ? "relative" : "absolute" } : undefined}>
                  <p className="text-sm tracking-[0.22em] text-[#E6C98A]">{stage.kicker}</p>
                  <p className="mt-2 font-serif text-2xl text-[#F6F1E8] sm:text-3xl">{stage.title}</p>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-[#C8BBA8] sm:text-base">{stage.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex gap-4">
              <div className="progress-track hidden sm:block" aria-hidden="true">
                <div className="progress-bar" data-progress="" />
              </div>
              <ol className="flex flex-1 flex-wrap gap-2 sm:grid">
                {STAGES.map((stage, index) => (
                  <li key={stage.kicker} className="sm:w-full">
                    <button
                      type="button"
                      onClick={() => go(index)}
                      aria-current={active === index ? "step" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-full border px-3 text-left text-xs uppercase tracking-[0.14em] sm:w-full sm:text-[0.68rem] ${
                        active === index
                          ? "border-[#E6C98A] text-[#F5E2B8]"
                          : "border-[#F6F1E8]/10 text-[#C8BBA8] hover:border-[#E6C98A]/30"
                      }`}
                    >
                      <span className="text-[#E6C98A]">{stage.kicker}</span>
                      <span className="hidden truncate sm:inline">{stage.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <p className="sr-only" aria-live="polite">
              {spoken}
            </p>
          </div>
          <div className="flex flex-col items-center">
            <Phone mode={reduced ? "static" : "scroll"} active={active} />
            <p className="mt-3 text-center text-[0.68rem] uppercase tracking-[0.18em] text-[#C8BBA8]">
              Illustrated sample · not a customer job
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
