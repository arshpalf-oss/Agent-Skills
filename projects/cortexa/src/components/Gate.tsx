import { useEffect, useRef } from "react";
import gsap from "gsap";
import { reducedMotion } from "../lib/motion";

/** Boot screen: a counter runs to 100, then two doors in: with sound or silent. Needed anyway: browsers lock audio until a click. */
export function Gate({ onEnter }: { onEnter: (sound: boolean) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const o = { v: 0 };
      const fast = reducedMotion();
      gsap
        .timeline()
        .to(o, {
          v: 100,
          duration: fast ? 0.1 : 1.8,
          ease: "power2.inOut",
          onUpdate: () => {
            if (num.current) num.current.textContent = String(Math.round(o.v)).padStart(3, "0");
            if (bar.current) bar.current.style.transform = `scaleX(${o.v / 100})`;
          },
        })
        .to(".gate-load", { opacity: 0, y: -10, duration: 0.4 }, "+=0.1")
        .fromTo(
          ".gate-choice > *",
          { opacity: 0, y: 20, filter: "blur(8px)" },
          { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.7, ease: "power2.out", stagger: 0.1, clearProps: "filter" },
          "-=0.1",
        );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div className="gate" ref={root}>
      <div className="gate-load">
        <span className="mono dim">AXIOM / BOOT</span>
        <span className="gate-num mono" ref={num}>000</span>
        <div className="gate-bar"><div ref={bar} /></div>
      </div>
      <div className="gate-choice">
        <h2>Axiom is ready.</h2>
        <p className="dim">The console uses sound. You can change it any time from the top bar.</p>
        <div className="gate-btns">
          <button className="btn solid" onClick={() => onEnter(true)}>Enter with sound</button>
          <button className="btn" onClick={() => onEnter(false)}>Enter silent</button>
        </div>
      </div>
    </div>
  );
}
