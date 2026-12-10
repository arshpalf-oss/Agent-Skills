import { useRef } from "react";
import { useEffect } from "react";
import { prefersReduced } from "../motion/tokens";

/**
 * A precision reticle instead of the system arrow. Desktop only, one gated
 * RAF that stops as soon as the pointer settles, and it never blocks input.
 */
export function Reticle() {
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReduced()) return;
    if (window.matchMedia("(hover: none)").matches) return;
    const el = dot.current;
    if (!el) return;

    let x = -100;
    let y = -100;
    let tx = -100;
    let ty = -100;
    let raf = 0;
    let running = false;

    const tick = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (Math.abs(tx - x) < 0.4 && Math.abs(ty - y) < 0.4) {
        running = false;
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      el.dataset.show = "1";
      const hot = (e.target as HTMLElement | null)?.closest?.("a,button,[data-cursor]");
      el.dataset.hot = hot ? "1" : "";
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };
    const leave = () => {
      el.dataset.show = "";
    };

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <div className="reticle" ref={dot} aria-hidden="true"><i /><i /><i /><i /></div>;
}
