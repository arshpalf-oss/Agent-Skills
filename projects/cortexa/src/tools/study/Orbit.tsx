import { useEffect, useRef, useState } from "react";
import type { Lecture } from "./studyData";
import { LEVELS } from "./studyData";

/** A 3D carousel of your lines: three rings (level 1 on top), one marker per line. Drag to spin, hover a marker to read it. */
export function Orbit({ lectures }: { lectures: Lecture[] }) {
  const lines = lectures.flatMap((l) => l.sections.flatMap((s) => s.lines)).filter((x) => x.pri > 0);
  const ring = (p: number) => lines.filter((x) => x.pri === p).slice(0, 24);
  const rings = [1, 2, 3].map((p) => ({ p, ls: ring(p), total: lines.filter((x) => x.pri === p).length }));
  const [rot, setRot] = useState(-20); const [tip, setTip] = useState("");
  const drag = useRef<{ x: number; r: number } | null>(null); const idle = useRef(true);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = performance.now();
    const f = (t: number) => { const dt = t - last; last = t; if (idle.current) setRot((r) => r + dt * 0.012); raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="sd-orbit" role="img" aria-label={`Your notes by level: ${rings.map((r) => `${r.total} ${LEVELS[r.p as 1 | 2 | 3].name}`).join(", ")}`}
      onPointerDown={(e) => { drag.current = { x: e.clientX, r: rot }; idle.current = false; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (drag.current) setRot(drag.current.r + (e.clientX - drag.current.x) * 0.6); }}
      onPointerUp={() => { drag.current = null; setTimeout(() => { if (!drag.current) idle.current = true; }, 1200); }}>
      <div className="sd-orbit-s" style={{ transform: `rotateX(-14deg) rotateY(${rot}deg)` }}>
        {rings.map((r, ri) => (
          <div key={r.p} className="sd-ring3" style={{ transform: `translateY(${(ri - 1) * 46}px)` }}>
            {r.ls.map((x, i) => <i key={x.id} className={`mk${r.p}`} style={{ transform: `rotateY(${(i / r.ls.length) * 360}deg) translateZ(${88 + ri * 12}px) rotateY(${-((i / r.ls.length) * 360) - rot}deg)` }} onPointerEnter={() => setTip(`${LEVELS[r.p as 1 | 2 | 3].mark} ${x.text}`)} onPointerLeave={() => setTip("")}>{LEVELS[r.p as 1 | 2 | 3].mark}</i>)}
          </div>
        ))}
      </div>
      <p className="sd-orbit-t">{tip || `${rings[0].total} ★ · ${rings[1].total} ● · ${rings[2].total} ○ · drag to spin`}</p>
    </div>
  );
}
