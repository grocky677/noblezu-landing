import { useEffect, useRef } from "react";
import { useReducedMotion } from "../useReducedMotion";
import { ParticleArchive } from "./ParticleArchive";
import { Showcase } from "./Showcase";

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function ChapterTransition() {
  const heroRef = useRef<HTMLElement>(null);
  const sequenceRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const hero = heroRef.current;
    const sequence = sequenceRef.current;
    if (!hero || !sequence || reduced) return;
    const sheet = sequence.querySelector<HTMLElement>(".chapter-sheet");
    if (!sheet) return;

    let frame = 0;

    const paint = () => {
      frame = 0;
      const view = window.innerHeight || 1;
      const heroRect = hero.getBoundingClientRect();
      const sequenceRect = sequence.getBoundingClientRect();
      const exit = clamp01((view - heroRect.bottom) / (view * 0.7));
      const enter = clamp01((view - sequenceRect.top) / (view * 0.9));

      if (exit < 0.004) {
        hero.style.removeProperty("transform");
        hero.style.removeProperty("opacity");
      } else {
        hero.style.transform = `translate3d(0, 0, 0) scale(${(1 - exit * 0.06).toFixed(4)})`;
        hero.style.opacity = (1 - exit * 0.26).toFixed(4);
      }

      sheet.style.setProperty("--chapter-enter", enter.toFixed(4));
      sheet.classList.toggle("is-settled", enter > 0.985);
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
      hero.style.removeProperty("transform");
      hero.style.removeProperty("opacity");
      sheet.style.removeProperty("--chapter-enter");
      sheet.classList.remove("is-settled");
    };
  }, [reduced]);

  return (
    <div className="chapter-transition">
      <Showcase heroRef={heroRef} />
      <div className="chapter-sequence" ref={sequenceRef}>
        <div className="chapter-sticky">
          <div className="chapter-sheet">
            <ParticleArchive />
          </div>
        </div>
      </div>
    </div>
  );
}
