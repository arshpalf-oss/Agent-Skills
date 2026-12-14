import { useEffect, useRef } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { reducedMotion } from "../../lib/motion";
import type { Mark } from "./marks";
import { PIECES } from "./pieces";

/** The paper roll that opens from a bookmark: rods at both ends, paper unrolls between them. */
export function Scroll({ x, y, flip, mark, date }: { x: number; y: number; flip: boolean; mark: Mark; date: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = root.current!;
    const paper = r.querySelector<HTMLElement>(".kr-paper")!;
    const full = paper.scrollHeight;
    sfx.kWind(4);
    if (reducedMotion()) { gsap.set(paper, { height: full }); return; }
    const tl = gsap.timeline();
    tl.fromTo(r, { opacity: 0, scale: 0.8, rotate: flip ? 4 : -4, transformOrigin: flip ? "100% 0" : "0 0" }, { opacity: 1, scale: 1, rotate: 0, duration: 0.3, ease: "back.out(1.6)" }, 0)
      .fromTo(".kr-rod.top", { rotate: -10 }, { rotate: 0, duration: 0.5, ease: "elastic.out(1,.5)" }, 0)
      .fromTo(paper, { height: 0 }, { height: full, duration: 0.65, ease: "power3.out" }, 0.05)
      .fromTo(paper.children, { opacity: 0, y: -8 }, { opacity: 1, y: 0, stagger: 0.07, duration: 0.35, ease: "power2.out" }, 0.3);
    return () => { tl.kill(); };
  }, [flip]);
  const piece = PIECES.find((p) => p.id === mark.piece)!;
  return (
    <div ref={root} className="kr-scr" style={{ left: x, top: y, transform: flip ? "translateX(-100%)" : undefined }} role="tooltip">
      <i className="kr-rod top" />
      <div className="kr-paper">
        <p className="kr-eyebrow">{piece.label} · {piece.meaning}</p>
        <p className="kr-scr-text kr-serif">{mark.text}</p>
        <small className="kr-mono">{date}</small>
      </div>
      <i className="kr-rod bot" />
    </div>
  );
}
