import { useEffect, useRef, type RefObject } from "react";

/** Runs a draw callback every animation frame, but only while the element is on screen and the tab is visible. */
export function useVisibleRaf(ref: RefObject<Element | null>, draw: (now: number) => void, fps = 60) {
  const fn = useRef(draw);
  fn.current = draw;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0, on = false, last = 0;
    const gap = 1000 / fps - 2;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < gap) return;
      last = t;
      fn.current(t);
    };
    const set = (v: boolean) => {
      if (v === on) return;
      on = v;
      if (v) raf = requestAnimationFrame(loop); else cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver((e) => set(e[0].isIntersecting && !document.hidden), { rootMargin: "80px" });
    io.observe(el);
    const vis = () => { if (document.hidden) set(false); };
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); cancelAnimationFrame(raf); };
  }, [ref, fps]);
}

/** Like useVisibleRaf, but `setup` runs once (canvas sizing etc.) and returns the per-frame draw function. */
export function useVisibleLoop(ref: RefObject<Element | null>, setup: () => (now: number) => void, fps = 60) {
  const draw = useRef<((now: number) => void) | null>(null);
  useEffect(() => { draw.current = setup(); return () => { draw.current = null; }; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useVisibleRaf(ref, (t) => draw.current?.(t), fps);
}
