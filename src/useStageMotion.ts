import { useEffect, type RefObject } from "react";
import { useReducedMotion } from "./useReducedMotion";

export function useStageMotion<T extends HTMLElement>(rootRef: RefObject<T | null>) {
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return;

    const frame = root.querySelector<HTMLElement>("[data-zoom]");
    const cards = [...root.querySelectorAll<HTMLElement>("[data-depth]")];
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let raf = 0;
    let px = 0;
    let py = 0;

    const paint = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      const view = window.innerHeight || 1;
      const raw = (view * 0.9 - rect.top) / (view + rect.height * 0.22);
      const progress = Math.min(1, Math.max(0, raw));
      if (frame) {
        const scale = 0.86 + progress * 0.22;
        const lift = (0.5 - progress) * 28;
        frame.style.transform = `translate3d(0, ${lift}px, 0) scale(${scale})`;
      }
      cards.forEach((card) => {
        const depth = Number(card.dataset.depth || "1");
        const y = (0.5 - progress) * 32 * depth + py * 16 * depth;
        const x = px * 20 * depth;
        const ry = fine ? px * 8 * depth : 0;
        const rx = fine ? py * -6 * depth : 0;
        card.style.transform = `translate3d(${x}px, ${y}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      if (!fine) return;
      const rect = root.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      px = (event.clientX - rect.left) / rect.width - 0.5;
      py = (event.clientY - rect.top) / rect.height - 0.5;
      schedule();
    };

    const onLeave = () => {
      px = 0;
      py = 0;
      schedule();
    };

    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      frame?.style.removeProperty("transform");
      cards.forEach((card) => card.style.removeProperty("transform"));
    };
  }, [reduced, rootRef]);
}
