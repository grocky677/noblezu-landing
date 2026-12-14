import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../useReducedMotion";

type Line = { text: string; italic?: boolean };

type HeadingProps = {
  lines: readonly Line[];
  id?: string;
  className?: string;
  as?: "h1" | "h2";
  /** Visually hidden text inside the heading. Does not change the painted lines. */
  srLabel?: string;
};

export function PopHeading({ lines, id, className, as = "h2", srLabel }: HeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced);
  const Tag = as;

  useEffect(() => {
    if (reduced) {
      setShown(true);
      return;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: "0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced]);

  let index = 0;
  return (
    <Tag id={id} ref={ref} className={["pop-heading", shown ? "is-in" : "", className].filter(Boolean).join(" ")}>
      {lines.map((line, lineIndex) => {
        const words = line.text.split(" ");
        const row = (
          <span key={line.text} className={line.italic ? "pop-line is-italic" : "pop-line"}>
            {words.map((word) => {
              const delay = index * 42;
              index += 1;
              return (
                <span key={`${line.text}-${word}-${delay}`} className="pop-word" style={{ transitionDelay: `${delay}ms` }}>
                  {word}
                </span>
              );
            })}
          </span>
        );
        if (!srLabel || lineIndex !== 0) return row;
        return (
          <Fragment key={line.text}>
            {row}
            <span className="sr-only">{srLabel}</span>
          </Fragment>
        );
      })}
    </Tag>
  );
}

type BlockProps = {
  children: ReactNode;
  className?: string;
};

export function PopBlock({ children, className }: BlockProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setShown(true);
      return;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <div ref={ref} className={["pop-block", shown ? "is-in" : "", className].filter(Boolean).join(" ")}>
      {children}
    </div>
  );
}
