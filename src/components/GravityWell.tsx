import { useEffect, useRef } from "react";
import { useReducedMotion } from "../useReducedMotion";

const SPACING = 52;
const STEP = SPACING / 6;
const LINE_W = 1.4;
const A_FAR = 0.175;
const A_NEAR = 0.22;
const SIGMA = 228;
const SIGMA_D = 255;
const PINCH = 0.56;
const CUTOFF = 3.7 * SIGMA_D;
const CUTOFF2 = CUTOFF * CUTOFF;
const DRAG_T = 0.13;
const DRAG_MAX = 72;
const SPRING_K = 62;
const SPRING_D = 9.6;
const SUB = 1 / 240;

function warp(px: number, py: number, sx: number, sy: number, wx: number, wy: number, t: number) {
  const dx = px - sx;
  const dy = py - sy;
  const r2 = dx * dx + dy * dy;
  if (r2 > CUTOFF2) return [px, py] as const;
  const g = Math.exp(-r2 / (2 * SIGMA * SIGMA));
  const gd = Math.exp(-r2 / (2 * SIGMA_D * SIGMA_D));
  const breath = 1 + 0.13 * Math.sin(0.03 * Math.sqrt(r2) - 4.8 * t);
  const pinch = PINCH * g * breath;
  return [px - dx * pinch + wx * gd, py - dy * pinch + wy * gd] as const;
}

export function GravityWell() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let raf = 0;
    let alive = true;
    let visible = false;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let acc = 0;
    let last = performance.now();
    const pointer = { x: 0, y: 0, seen: false };
    const pos = { x: 0, y: 0 };
    const vel = { x: 0, y: 0 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!pointer.seen) {
        pos.x = 0.34 * width;
        pos.y = 0.72 * height;
        vel.x = 0;
        vel.y = 0;
      }
      if (reduced) draw(0);
    };

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.seen = true;
    };

    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#101113";
      ctx.fillRect(0, 0, width, height);

      const sx = pos.x;
      const sy = pos.y;
      if (!reduced) {
        const tint = ctx.createRadialGradient(sx, sy, 0, sx, sy, 1.55 * SIGMA);
        tint.addColorStop(0, "rgba(222, 232, 255, 0.10)");
        tint.addColorStop(0.28, "rgba(222, 232, 255, 0.058)");
        tint.addColorStop(0.62, "rgba(222, 232, 255, 0.018)");
        tint.addColorStop(1, "rgba(222, 232, 255, 0)");
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, width, height);
      }

      const reach = 3 * SIGMA;
      if (reduced) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${A_FAR})`;
      } else {
        const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, reach);
        for (let i = 0; i <= 10; i += 1) {
          const f = i / 10;
          const dist = f * reach;
          const alpha = A_FAR + A_NEAR * Math.exp(-(dist * dist) / (2 * SIGMA * SIGMA));
          grad.addColorStop(f, `rgba(255, 255, 255, ${alpha.toFixed(4)})`);
        }
        ctx.strokeStyle = grad;
      }
      ctx.lineWidth = LINE_W;
      ctx.lineJoin = "round";
      ctx.lineCap = "butt";

      const crisp = dpr < 2 ? 0.5 : 0;
      const originX = Math.round(width / 2 - Math.ceil(width / 2 / SPACING + 2) * SPACING) + crisp;
      const originY = Math.round(height / 2 - Math.ceil(height / 2 / SPACING + 2) * SPACING) + crisp;
      const xEnd = width + SPACING * 2;
      const yEnd = height + SPACING * 2;
      const t = now / 1000;

      let wx = 0;
      let wy = 0;
      if (!reduced) {
        wx = vel.x * DRAG_T;
        wy = vel.y * DRAG_T;
        const length = Math.hypot(wx, wy);
        if (length > DRAG_MAX) {
          const scale = DRAG_MAX / length;
          wx *= scale;
          wy *= scale;
        }
      }

      ctx.beginPath();
      for (let y = originY; y <= yEnd; y += SPACING) {
        let open = false;
        for (let x = originX; x <= xEnd; x += STEP) {
          const point = reduced ? ([x, y] as const) : warp(x, y, sx, sy, wx, wy, t);
          if (!open) {
            ctx.moveTo(point[0], point[1]);
            open = true;
          } else ctx.lineTo(point[0], point[1]);
        }
      }
      for (let x = originX; x <= xEnd; x += SPACING) {
        let open = false;
        for (let y = originY; y <= yEnd; y += STEP) {
          const point = reduced ? ([x, y] as const) : warp(x, y, sx, sy, wx, wy, t);
          if (!open) {
            ctx.moveTo(point[0], point[1]);
            open = true;
          } else ctx.lineTo(point[0], point[1]);
        }
      }
      ctx.stroke();
    };

    const tick = (now: number) => {
      if (!alive || !visible) {
        raf = 0;
        return;
      }
      raf = window.requestAnimationFrame(tick);
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.05) dt = 0.05;
      if (dt < 0) dt = 0;
      acc += dt;
      const targetX = pointer.seen ? pointer.x : 0.34 * width;
      const targetY = pointer.seen ? pointer.y : 0.72 * height;
      let steps = 0;
      while (acc >= SUB && steps < 24) {
        vel.x += ((targetX - pos.x) * SPRING_K - vel.x * SPRING_D) * SUB;
        vel.y += ((targetY - pos.y) * SPRING_K - vel.y * SPRING_D) * SUB;
        pos.x += vel.x * SUB;
        pos.y += vel.y * SUB;
        acc -= SUB;
        steps += 1;
      }
      if (steps === 24) acc = 0;
      draw(now);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const visibility = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !reduced && !raf) {
          last = performance.now();
          raf = window.requestAnimationFrame(tick);
        }
      },
      { rootMargin: "80px" },
    );
    visibility.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    if (reduced) draw(0);

    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      visibility.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className="gravity-well" aria-hidden="true" />;
}
