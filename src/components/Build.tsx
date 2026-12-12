import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MockCall } from "./MockCall";
import { Services } from "./Services";

export function Build() {
  const rootRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const [serviceStep, setServiceStep] = useState(0);
  const [callSeen, setCallSeen] = useState(false);

  const onReveal = useCallback((step: number) => {
    setServiceStep((current) => Math.max(current, step));
  }, []);

  const onSeen = useCallback(() => {
    setCallSeen(true);
  }, []);

  const measure = useCallback(() => {
    const root = rootRef.current;
    const rail = railRef.current;
    const fill = fillRef.current;
    if (!root || !rail || !fill) return;
    const phone = root.querySelector(".phone");
    if (!phone) return;
    const origin = rail.getBoundingClientRect().top;
    const phoneTop = phone.getBoundingClientRect().top;
    const railHeight = Math.max(0, phoneTop - origin - 12);
    rail.style.height = `${railHeight}px`;

    let progress = 0;
    if (callSeen) {
      progress = railHeight;
    } else {
      const cards = root.querySelectorAll(".service.is-visible");
      const last = cards[cards.length - 1];
      if (last) {
        const dot = last.getBoundingClientRect().top + 28;
        progress = Math.min(railHeight, Math.max(0, dot - origin));
      }
    }
    fill.style.height = `${Math.max(0, progress)}px`;
  }, [callSeen]);

  useLayoutEffect(() => {
    measure();
  }, [measure, serviceStep, callSeen]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    if (document.fonts) void document.fonts.ready.then(onResize).catch(() => undefined);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(onResize);
      observer.observe(node);
    }
    return () => {
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [measure]);

  return (
    <div className="build" ref={rootRef} data-step={callSeen ? 4 : serviceStep} data-testid="build">
      <div className="build-col">
        <div className="rail" ref={railRef} aria-hidden="true">
          <span className="rail-fill" ref={fillRef} />
        </div>
        <Services onReveal={onReveal} />
        <MockCall onSeen={onSeen} />
      </div>
    </div>
  );
}
