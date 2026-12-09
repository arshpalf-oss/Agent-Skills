import { useEffect, useRef } from "react";

/**
 * A requestAnimationFrame loop that only runs when it can be seen.
 *
 *  · starts when the element intersects the viewport
 *  · stops when scrolled away, when the tab is hidden, or when the window blurs
 *  · caps the delta after a pause so a resumed loop never takes a giant step
 *  · cancels on unmount
 *
 * This is the gate the `optimize-web-animations` skill asks for: offscreen work
 * has to stop, and CSS `animation-play-state` cannot pause a JS loop.
 */
export function useRaf(
  el: React.RefObject<Element | null>,
  cb: (t: number, dt: number) => void,
  opts: { runOnce?: boolean; fps?: number } = {},
) {
  const fn = useRef(cb);
  fn.current = cb;
  const once = useRef(opts.runOnce ?? false);
  const fps = opts.fps ?? 0;

  useEffect(() => {
    const node = el.current;
    if (!node) return;

    let raf = 0;
    let last = 0;
    let acc = 0;
    let active = false;
    let visible = document.visibilityState === "visible";
    let focused = document.hasFocus();
    let inView = false;
    let dead = false;

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      node.removeAttribute("data-animation-active");
    };

    const frame = (t: number) => {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const dtRaw = last ? t - last : 16.7;
      last = t;
      // cap the delta: a tab that was hidden must not resume with a 4 s step
      const dt = Math.min(dtRaw, 50);
      if (fps) {
        acc += dt;
        if (acc < 1000 / fps) return;
        acc = 0;
      }
      fn.current(t / 1000, dt / 1000);
      if (once.current) stop();
    };

    const start = () => {
      if (raf || dead) return;
      last = 0;
      raf = requestAnimationFrame(frame);
      node.setAttribute("data-animation-active", "true");
    };

    const sync = () => {
      active = inView && visible && focused;
      if (active) start();
      else stop();
    };

    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        sync();
      },
      { rootMargin: "120px", threshold: 0.01 },
    );
    io.observe(node);

    const onVis = () => {
      visible = document.visibilityState === "visible";
      sync();
    };
    const onFocus = () => {
      focused = true;
      sync();
    };
    const onBlur = () => {
      focused = false;
      sync();
    };

    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);

    return () => {
      dead = true;
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
    };
  }, [el, fps]);
}
