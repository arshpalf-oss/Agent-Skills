import { useEffect, useRef } from "react";

/** The easylog cursor disc: eases toward the pointer, 30% of the remaining distance per frame at 60 fps. Mouse devices only. */
export function DiscCursor() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    const d = el.current!; let x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = performance.now(), seen = false;
    const move = (e: MouseEvent) => { tx = e.clientX; ty = e.clientY; if (!seen) { x = tx; y = ty; seen = true; } d.style.opacity = "1"; };
    const out = (e: MouseEvent) => { if (!e.relatedTarget) d.style.opacity = "0"; };
    const tick = (now: number) => { const k = 1 - 0.7 ** ((now - last) / 16.67); last = now; x += (tx - x) * k; y += (ty - y) * k; d.style.transform = `translate(${x}px,${y}px)`; raf = requestAnimationFrame(tick); };
    window.addEventListener("mousemove", move); document.addEventListener("mouseout", out); raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener("mousemove", move); document.removeEventListener("mouseout", out); cancelAnimationFrame(raf); };
  }, []);
  return <div className="sd-disc" ref={el} aria-hidden="true" />;
}
