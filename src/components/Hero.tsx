import { lazy, Suspense, useEffect, useState } from "react";
import { motion, setFocus, subscribeFocus } from "../motion";
import { useReducedMotion } from "../useReducedMotion";

const Scene3D = lazy(() => import("./Scene3D").then((mod) => ({ default: mod.Scene3D })));

const PILLS = [
  { label: "HVAC · AC", focus: 0 },
  { label: "Auto Body · Car", focus: 1 },
  { label: "Appliances", focus: 2 },
] as const;

const LINES = [
  "Sample · the customer joins from a link on your website.",
  "Sample · fan grille held. The call recording is consented.",
  "Sample · $600.50 is waiting at the owner approval gate.",
];

type Props = {
  onDemo: () => void;
};

export function Hero({ onDemo }: Props) {
  const reduced = useReducedMotion();
  const [shown, setShownIndex] = useState(motion.shown);
  const [line, setLine] = useState(0);

  useEffect(() => subscribeFocus(() => setShownIndex(motion.shown)), []);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setLine((value) => (value + 1) % LINES.length), 4200);
    return () => window.clearInterval(id);
  }, [reduced]);

  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pb-6 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-4" data-testid="hero">
      <div>
        <p className="eyebrow">24/7 live AI visual intake</p>
        <h1 className="mt-4 max-w-xl font-serif text-[2.35rem] font-medium leading-[1.02] text-[#F6F1E8] sm:text-5xl lg:text-[3.7rem] lg:leading-[0.98]">
          Seen live. Priced to the cent. Sent only when you approve.
        </h1>
        <p className="mt-4 max-w-xl text-[0.98rem] leading-relaxed text-[#C8BBA8] sm:text-base">
          FaceTime AI Visual Intake, an AI Quoting Agent, and a Lead Messenger. Your customer joins from the website. The quote waits at your gate. Nothing is sent until you tap Approve.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="gold-button" onClick={onDemo}>
            Request Private Demo
          </button>
          <a className="ghost-button" href="#offer">
            See The Offer
          </a>
        </div>

        <div className="hairline mt-7 max-w-xl p-4 sm:p-5" data-testid="live-preview">
          <div className="relative z-[1]">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Flagship system</p>
              <p className="inline-flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.18em] text-[#C8BBA8]">
                <span className="live-dot" aria-hidden="true" />
                Intake live
              </p>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F6F1E8]">
              <li className="flex gap-3"><span className="text-[#E6C98A]">01</span> FaceTime AI Visual Intake</li>
              <li className="flex gap-3"><span className="text-[#E6C98A]">02</span> AI Quoting Agent</li>
              <li className="flex gap-3"><span className="text-[#E6C98A]">03</span> Lead Messenger, once approved</li>
            </ul>
            <p key={line} className="trade-preview mt-4 border-t border-[#E6C98A]/15 pt-3 text-sm text-[#C8BBA8]">
              {LINES[line]}
            </p>
          </div>
        </div>
      </div>

      <div>
        <Suspense
          fallback={
            <div className="studio-frame h-[280px] w-full sm:h-[360px] lg:h-[420px]" role="img" aria-label="Loading the studio models" />
          }
        >
          <Scene3D />
        </Suspense>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Focus a studio object">
          {PILLS.map((pill) => {
            const active = shown === pill.focus;
            return (
              <button
                key={pill.label}
                type="button"
                aria-pressed={active}
                onMouseEnter={() => setFocus(pill.focus)}
                onFocus={() => setFocus(pill.focus)}
                onClick={() => setFocus(pill.focus)}
                className={`min-h-11 rounded-full border px-3 py-2 text-[0.68rem] uppercase tracking-[0.16em] ${
                  active
                    ? "border-[#E6C98A] bg-[#E6C98A]/10 text-[#F5E2B8]"
                    : "border-[#F6F1E8]/15 text-[#C8BBA8] hover:border-[#E6C98A]/50"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
