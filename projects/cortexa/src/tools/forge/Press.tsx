import { useEffect, useRef } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";

/** Overlay: a plate comes down on the sheet, sparks fly, a tray slides out. Purely visual: the file is built while it plays. */
export function Press({ label, onDone }: { label: string; onDone: () => void }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const red = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (red) { sfx.fDing(); const t = setTimeout(onDone, 350); return () => clearTimeout(t); }
    const c = gsap.context(() => {
      gsap.timeline({ onComplete: onDone })
        .fromTo(".fg-pr-plate", { y: -220 }, { y: 0, duration: 0.5, ease: "power4.in" }, 0.1)
        .call(() => sfx.fPress(), undefined, 0.58)
        .fromTo(".fg-pr-spark", { scale: 0, opacity: 1, x: 0, y: 0 }, { scale: 1, opacity: 0, x: (i) => (i - 3.5) * 46, y: (i) => -30 - (i % 3) * 22, duration: 0.5, ease: "power2.out", stagger: 0.01 }, 0.6)
        .to(".fg-pr-sheet", { scaleY: 0.82, duration: 0.12, yoyo: true, repeat: 1 }, 0.6)
        .to(".fg-pr-plate", { y: -220, duration: 0.45, ease: "power2.out" }, 1.0)
        .fromTo(".fg-pr-out", { xPercent: -140 }, { xPercent: 0, duration: 0.45, ease: "expo.out" }, 1.1)
        .call(() => sfx.fDing(), undefined, 1.35)
        .to(r.current, { opacity: 0, duration: 0.3 }, 1.8);
    }, r);
    return () => c.revert();
  }, [onDone]);
  return (
    <div className="fg-press" ref={r} role="status" aria-live="polite">
      <div className="fg-pr-stage">
        <div className="fg-pr-plate" />
        <div className="fg-pr-bed"><div className="fg-pr-sheet" />{Array.from({ length: 8 }, (_, i) => <i key={i} className="fg-pr-spark" />)}</div>
        <div className="fg-pr-out">{label}</div>
      </div>
      <p>Forging…</p>
    </div>
  );
}
