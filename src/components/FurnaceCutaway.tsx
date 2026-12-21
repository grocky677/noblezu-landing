import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useReducedMotion } from "../useReducedMotion";

const VIEW_W = 760;
const VIEW_H = 940;

type IssueId = "healthy" | "ignition" | "airflow" | "filter" | "limit";

type Issue = {
  id: IssueId;
  label: string;
  part: string;
  reads: { k: string; v: string }[];
  caller: string;
  jet: string;
  book: string;
};

const ORDER: IssueId[] = ["healthy", "ignition", "airflow", "filter", "limit"];

const ISSUES: Record<IssueId, Issue> = {
  healthy: {
    id: "healthy",
    label: "Healthy run",
    part: "All systems",
    reads: [
      { k: "Flame", v: "4.2 µA" },
      { k: "Limit", v: "Closed" },
      { k: "Filter", v: '0.18"' },
      { k: "Blower", v: "940 CFM" },
    ],
    caller: "It's heating. I just want the noise checked.",
    jet: "Burners are proven and the blower is at design speed. Jet offers a seasonal visit instead of a diagnostic roll.",
    book: "Seasonal window · held for the owner",
  },
  ignition: {
    id: "ignition",
    label: "No ignition",
    part: "Flame sensor",
    reads: [
      { k: "Flame", v: "0.0 µA" },
      { k: "Igniter", v: "Glowing" },
      { k: "Valve", v: "Closed" },
      { k: "Inducer", v: "On" },
    ],
    caller: "It clicks, the fan hums, and it never lights.",
    jet: "Camera on the burner door. The flame sensor is open. Jet drafts the igniter and sensor, then holds the quote.",
    book: "Friday 8–10 · quote held",
  },
  airflow: {
    id: "airflow",
    label: "Weak airflow",
    part: "Blower",
    reads: [
      { k: "Blower", v: "310 CFM" },
      { k: "Static", v: '0.92"' },
      { k: "Limit", v: "Climbing" },
      { k: "Flame", v: "Steady" },
    ],
    caller: "Air is coming out, but the rooms stay cold.",
    jet: "Jet sees a slow wheel and rising static. It flags the blower motor and asks for the filter on camera.",
    book: "Motor check · quote held",
  },
  filter: {
    id: "filter",
    label: "Dirty filter",
    part: "Filter rack",
    reads: [
      { k: "Filter", v: '0.81"' },
      { k: "Blower", v: "Loaded" },
      { k: "Coil", v: "Clear" },
      { k: "Flame", v: "Steady" },
    ],
    caller: "I have not changed it since last winter.",
    jet: "The rack is packed. Jet books a filter change and skips the look-only truck.",
    book: "Filter visit · held for approval",
  },
  limit: {
    id: "limit",
    label: "High limit",
    part: "Heat exchanger",
    reads: [
      { k: "Limit", v: "Open" },
      { k: "Supply", v: "168°" },
      { k: "Burners", v: "Off" },
      { k: "Blower", v: "High" },
    ],
    caller: "It runs, then the burners shut off.",
    jet: "Heat is trapped in the exchanger. Jet holds a high-limit call and keeps the blower story on the quote.",
    book: "Priority window · quote held",
  },
};

const LOOP: readonly (readonly [number, number])[] = [
  [110, 760],
  [188, 748],
  [270, 760],
  [345, 748],
  [345, 640],
  [345, 520],
  [345, 400],
  [345, 290],
  [400, 206],
  [650, 206],
];

const DRAFT: readonly (readonly [number, number])[] = [
  [400, 545],
  [360, 470],
  [340, 360],
  [326, 70],
];

type Speck = { t: number; lane: number; speed: number; size: number };

function hash(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function along(points: readonly (readonly [number, number])[], t: number) {
  const spans: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const len = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    spans.push(len);
    total += len;
  }
  let dist = ((t % 1) + 1) % 1 * total;
  for (let i = 0; i < spans.length; i += 1) {
    if (dist <= spans[i] || i === spans.length - 1) {
      const u = spans[i] === 0 ? 0 : Math.min(1, dist / spans[i]);
      return {
        x: points[i][0] + (points[i + 1][0] - points[i][0]) * u,
        y: points[i][1] + (points[i + 1][1] - points[i][1]) * u,
      };
    }
    dist -= spans[i];
  }
  const last = points[points.length - 1];
  return { x: last[0], y: last[1] };
}

function onKey(event: KeyboardEvent, pick: () => void) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    pick();
  }
}

export function FurnaceCutaway() {
  const reduced = useReducedMotion();
  const [issue, setIssue] = useState<IssueId>("healthy");
  const sectionRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const issueRef = useRef(issue);
  const locked = useRef(false);
  issueRef.current = issue;
  const rawId = useId().replace(/:/g, "");
  const paint = (name: string) => `${rawId}-${name}`;
  const active = ISSUES[issue];

  const choose = (next: IssueId) => {
    locked.current = true;
    setIssue(next);
  };

  useEffect(() => {
    if (reduced) return;
    const section = sectionRef.current;
    if (!section) return;
    let timer = 0;
    const start = () => {
      if (timer) return;
      timer = window.setInterval(() => {
        if (locked.current || document.hidden) return;
        setIssue((current) => ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]);
      }, 6500);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start();
      },
      { threshold: 0.4 },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      if (timer) window.clearInterval(timer);
    };
  }, [reduced]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const svg = svgRef.current;
    const section = sectionRef.current;
    if (!canvas || !svg || !section) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mobile = window.matchMedia("(max-width: 800px)").matches;
    const specks: Speck[] = Array.from({ length: mobile ? 40 : 68 }, (_, i) => ({
      t: hash(i + 2),
      lane: (hash(i + 19) - 0.5) * 26,
      speed: 0.72 + hash(i + 41) * 0.7,
      size: 1.15 + hash(i + 7) * 1.9,
    }));

    const metrics = { w: 1, h: 1 };
    let raf = 0;
    let alive = true;
    let visible = false;
    let last = performance.now();

    const resize = () => {
      const rect = svg.getBoundingClientRect();
      const host = (canvas.parentElement ?? section).getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      canvas.style.left = `${rect.left - host.left}px`;
      canvas.style.top = `${rect.top - host.top}px`;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      metrics.w = w;
      metrics.h = h;
    };

    const draw = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, metrics.w, metrics.h);
      if (reduced) return;
      const mode = issueRef.current;
      const rate = mode === "limit" ? 0.2 : mode === "airflow" || mode === "filter" ? 0.055 : mode === "ignition" ? 0.09 : 0.13;
      const route = mode === "ignition" ? DRAFT : LOOP;
      const sx = metrics.w / VIEW_W;
      const sy = metrics.h / VIEW_H;
      ctx.save();
      ctx.scale(sx, sy);
      for (const speck of specks) {
        speck.t = (speck.t + dt * rate * speck.speed) % 1;
        let travel = speck.t;
        if (mode === "filter") travel *= 0.3;
        else if (mode === "airflow") travel *= 0.66;
        const point = along(route, travel);
        const hot = mode === "limit" || (mode === "healthy" && travel > 0.34 && travel < 0.78);
        const alpha = mode === "filter" && travel > 0.22 ? 0.15 : 0.28 + (hot ? 0.45 : 0.15);
        ctx.fillStyle = hot ? `rgba(255, 156, 74, ${alpha})` : `rgba(226, 232, 238, ${alpha})`;
        ctx.beginPath();
        ctx.arc(point.x + speck.lane * (mode === "ignition" ? 0.35 : 1), point.y, speck.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      if (!alive) return;
      if (!visible || document.hidden || reduced) {
        raf = 0;
        return;
      }
      draw(now);
      raf = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (!raf && !reduced && visible) {
        last = performance.now();
        raf = window.requestAnimationFrame(tick);
      }
    };

    resize();
    if (reduced) draw(0);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(svg);
    resizeObserver.observe(section);
    const visibility = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
      },
      { rootMargin: "80px" },
    );
    visibility.observe(section);
    const onVis = () => {
      if (!document.hidden) start();
    };
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      alive = false;
      if (raf) window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduced]);

  return (
    <section
      className="archive furnace-archive"
      id="archive"
      ref={sectionRef}
      aria-labelledby="archive-heading"
      data-testid="archive"
    >
      <div className="furnace-layout">
        <div className="furnace-stage">
          <svg
            ref={svgRef}
            className="furnace-svg"
            data-issue={issue}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            role="group"
            aria-label="Interactive furnace cutaway"
          >
            <defs>
              <linearGradient id={paint("steel")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f4f6f8" />
                <stop offset="0.42" stopColor="#c5ccd3" />
                <stop offset="1" stopColor="#6e767e" />
              </linearGradient>
              <linearGradient id={paint("side")} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#8e969e" />
                <stop offset="1" stopColor="#3e454c" />
              </linearGradient>
              <linearGradient id={paint("top")} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#aeb6be" />
                <stop offset="1" stopColor="#f7f8f9" />
              </linearGradient>
              <linearGradient id={paint("cavity")} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#343b42" />
                <stop offset="1" stopColor="#14171b" />
              </linearGradient>
              <linearGradient id={paint("flame")} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#ff6a2a" />
                <stop offset="0.55" stopColor="#ffb15a" />
                <stop offset="1" stopColor="#fff6dc" />
              </linearGradient>
              <linearGradient id={paint("copper")} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f6d3b8" />
                <stop offset="1" stopColor="#b56d45" />
              </linearGradient>
              <radialGradient id={paint("heat")} cx="50%" cy="45%" r="55%">
                <stop offset="0" stopColor="#ffb15a" stopOpacity="0.9" />
                <stop offset="1" stopColor="#ffb15a" stopOpacity="0" />
              </radialGradient>
            </defs>

            <ellipse cx="360" cy="888" rx="250" ry="16" fill="#000" opacity="0.38" />

            <g className={issue === "limit" ? "part is-hot" : "part"} role="button" tabIndex={0} aria-pressed={issue === "limit"} aria-label="Flue and high limit" onClick={() => choose("limit")} onKeyDown={(event) => onKey(event, () => choose("limit"))}>
              <rect className="flue" x="300" y="26" width="34" height="108" rx="8" fill="#4a5158" />
              <rect x="368" y="40" width="26" height="92" rx="8" fill="#d5dbe1" />
              <rect className="hit" x="286" y="16" width="130" height="120" />
            </g>

            <path d="M168 168 L214 118 H560 L514 168 Z" fill={`url(#${paint("top")})`} />
            <path d="M514 168 L560 118 V792 L514 842 Z" fill={`url(#${paint("side")})`} />
            <path d="M168 168 H514 V842 H168 Z" fill={`url(#${paint("steel")})`} />
            <path d="M196 248 H486 V816 H196 Z" fill={`url(#${paint("cavity")})`} />
            <path d="M196 248 H486" stroke="rgba(255,255,255,0.35)" strokeWidth="3" />

            <path d="M360 198 H650 a16 16 0 0 1 0 32 H400 L360 214 Z" fill="#e4eaee" />
            <path d="M392 208 H630" stroke="rgba(255,255,255,0.5)" strokeWidth="5" strokeLinecap="round" />

            <g className="inducer wheel">
              <circle cx="352" cy="292" r="30" fill="#1c2126" stroke="#9aa3ab" strokeWidth="4" />
              {Array.from({ length: 6 }, (_, i) => (
                <line key={i} x1="352" y1="292" x2={352 + Math.cos((i / 6) * Math.PI * 2) * 22} y2={292 + Math.sin((i / 6) * Math.PI * 2) * 22} stroke="#c5ccd3" strokeWidth="2" />
              ))}
              <circle cx="352" cy="292" r="6" fill="#e7edf1" />
            </g>

            <g className={issue === "limit" ? "part is-hot" : "part"} role="button" tabIndex={0} aria-pressed={issue === "limit"} aria-label="Heat exchanger" onClick={() => choose("limit")} onKeyDown={(event) => onKey(event, () => choose("limit"))}>
              <ellipse className="hx-glow" cx="345" cy="430" rx="132" ry="86" fill={`url(#${paint("heat")})`} />
              {[228, 286, 344, 402].map((x) => (
                <rect key={x} className="hx-cell" x={x} y="348" width="48" height="156" rx="18" />
              ))}
              <circle className="sensor sensor-limit" cx="456" cy="360" r="7" />
              <rect className="hit" x="214" y="330" width="250" height="190" />
            </g>

            <g className={issue === "ignition" ? "part is-hot" : "part"} role="button" tabIndex={0} aria-pressed={issue === "ignition"} aria-label="Burners and flame sensor" onClick={() => choose("ignition")} onKeyDown={(event) => onKey(event, () => choose("ignition"))}>
              {[250, 312, 374, 436].map((x, index) => (
                <g key={x} className={`flame-set flame-${index}`}>
                  <path className="flame" d={`M ${x - 12} 548 C ${x - 20} 500, ${x - 6} 470, ${x} 446 C ${x + 6} 470, ${x + 20} 500, ${x + 12} 548 Z`} fill={`url(#${paint("flame")})`} />
                  <path className="flame-core" d={`M ${x - 5} 548 C ${x - 7} 514, ${x - 2} 492, ${x} 476 C ${x + 2} 492, ${x + 7} 514, ${x + 5} 548 Z`} fill="#fff6dc" />
                  <rect x={x - 7} y="546" width="14" height="28" rx="3" fill="#2c3136" />
                </g>
              ))}
              <rect className="igniter" x="292" y="528" width="7" height="26" rx="2" />
              <path className="sensor sensor-flame" d="M404 560 V508" />
              <rect x="236" y="572" width="230" height="12" rx="6" fill="#3c434a" />
              <rect className="valve" x="196" y="588" width="52" height="38" rx="6" fill={`url(#${paint("copper")})`} />
              <rect className="hit" x="188" y="430" width="280" height="210" />
            </g>

            <g className={issue === "airflow" ? "part is-hot" : "part"} role="button" tabIndex={0} aria-pressed={issue === "airflow"} aria-label="Blower motor" onClick={() => choose("airflow")} onKeyDown={(event) => onKey(event, () => choose("airflow"))}>
              <rect x="214" y="648" width="262" height="156" rx="22" fill="#23282e" stroke="#6d767e" strokeWidth="3" />
              <g className="wheel blower-wheel">
                <circle cx="345" cy="726" r="64" fill="#12161a" stroke="#d5dbe1" strokeWidth="5" />
                {Array.from({ length: 8 }, (_, i) => (
                  <line key={i} x1="345" y1="726" x2={345 + Math.cos((i / 8) * Math.PI * 2) * 52} y2={726 + Math.sin((i / 8) * Math.PI * 2) * 52} stroke="#9aa3ab" strokeWidth="3" strokeLinecap="round" />
                ))}
                <circle cx="345" cy="726" r="12" fill="#e8eef2" />
              </g>
              <rect x="430" y="690" width="36" height="48" rx="8" fill="#4c555d" />
              <circle className="sensor sensor-blower" cx="470" cy="668" r="6" />
              <rect className="hit" x="206" y="640" width="280" height="172" />
            </g>

            <g className={issue === "filter" ? "part is-hot" : "part"} role="button" tabIndex={0} aria-pressed={issue === "filter"} aria-label="Return filter" onClick={() => choose("filter")} onKeyDown={(event) => onKey(event, () => choose("filter"))}>
              <path d="M168 700 H210 V790 H168" fill="none" stroke="#9aa3ab" strokeWidth="8" />
              <rect x="36" y="640" width="132" height="186" rx="12" fill="#d7dee4" stroke="#8b949c" strokeWidth="3" />
              {Array.from({ length: 7 }, (_, i) => (
                <path key={i} className="filter-media" d={`M ${54 + i * 15} 658 V808`} />
              ))}
              <circle className="sensor sensor-filter" cx="154" cy="668" r="6" />
              <rect className="hit" x="28" y="628" width="150" height="208" />
            </g>

            <path className="cabinet-door" d="M514 268 L648 236 V804 L514 816 Z" fill={`url(#${paint("steel")})`} opacity="0.92" />
            <rect x="592" y="500" width="10" height="54" rx="3" fill="#2a3036" />
            {Array.from({ length: 7 }, (_, i) => (
              <circle key={i} cx="184" cy={210 + i * 86} r="3.2" fill="#2d343b" />
            ))}
          </svg>
          <canvas ref={canvasRef} className="archive-canvas furnace-air" data-testid="archive-canvas" aria-hidden="true" />
        </div>

        <aside className="jet-intake" aria-live="polite">
          <p className="eyebrow">Jet AI intake</p>
          <h2 id="archive-heading">The furnace, on the call.</h2>
          <p className="jet-part">{active.part}</p>
          <div key={active.id} className="jet-body">
            <p className="jet-state">{active.label}</p>
            <ul className="jet-reads">
              {active.reads.map((read) => (
                <li key={read.k}>
                  <strong>{read.k}</strong>
                  <span>{read.v}</span>
                </li>
              ))}
            </ul>
            <p className="jet-line">
              <b>Caller</b>
              {active.caller}
            </p>
            <p className="jet-line">
              <b>Jet</b>
              {active.jet}
            </p>
            <p className="jet-book">{active.book}</p>
          </div>
        </aside>
      </div>

      <div className="furnace-issues" role="tablist" aria-label="Furnace issue states">
        {ORDER.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={issue === id}
            className={issue === id ? "is-on" : ""}
            onClick={() => choose(id)}
          >
            {ISSUES[id].label}
          </button>
        ))}
      </div>
    </section>
  );
}
