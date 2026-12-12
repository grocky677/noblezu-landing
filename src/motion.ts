type Listener = () => void;

export const motion = {
  page: 0,
  pointerX: 0,
  pointerY: 0,
  focus: 0,
  focusHeld: false,
  shown: 0,
};

const listeners = new Set<Listener>();

export function subscribeFocus(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function setFocus(index: number) {
  motion.focus = index;
  motion.focusHeld = true;
  motion.shown = index;
  listeners.forEach((fn) => fn());
}

export function setShown(index: number) {
  if (motion.shown === index) return;
  motion.shown = index;
  listeners.forEach((fn) => fn());
}

export function bindPageMotion() {
  let frame = 0;

  const measure = () => {
    frame = 0;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    motion.page = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
  };

  const onScroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(measure);
  };

  const onPointer = (event: PointerEvent) => {
    motion.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    motion.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
  };

  measure();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointermove", onPointer, { passive: true });

  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointermove", onPointer);
    if (frame) cancelAnimationFrame(frame);
  };
}
