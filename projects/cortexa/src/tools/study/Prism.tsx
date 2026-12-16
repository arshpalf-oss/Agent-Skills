import { useEffect, useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { SUBJECTS, type Lecture } from "./studyData";

const N = SUBJECTS.length, W = 128, APO = Math.round(W / 2 / Math.tan(Math.PI / N));
/** A seven-sided prism, one face per subject. Drag to spin; it settles on a face. Click a face to open it. */
export function Prism({ lectures, onPick }: { lectures: Lecture[]; onPick: (subject: string) => void }) {
  const [rot, setRot] = useState(0);
  const drag = useRef<{ x: number; r: number; moved: boolean } | null>(null);
  const idle = useRef(true); const last = useRef(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, t0 = performance.now();
    const f = (t: number) => { const dt = t - t0; t0 = t; if (idle.current) setRot((r) => r + dt * 0.008); raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, []);
  const front = ((Math.round(-rot / (360 / N)) % N) + N) % N;
  useEffect(() => { if (front !== last.current) { last.current = front; sfx.sSpin(); } }, [front]);
  return (
    <div className="sd-prism" onPointerDown={(e) => { drag.current = { x: e.clientX, r: rot, moved: false }; idle.current = false; }}
      onPointerMove={(e) => { const d = drag.current; if (d) { if (!d.moved && Math.abs(e.clientX - d.x) > 4) { d.moved = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } setRot(d.r + (e.clientX - d.x) * 0.5); } }}
      onPointerUp={() => { const d = drag.current; drag.current = null; if (d?.moved) setRot((r) => Math.round(r / (360 / N)) * (360 / N)); setTimeout(() => { if (!drag.current) idle.current = true; }, 2500); }}>
      <div className="sd-prism-s" style={{ transform: `translateZ(-${APO}px) rotateY(${rot}deg)` }}>
        {SUBJECTS.map((s, i) => {
          const n = lectures.filter((l) => l.status === "built" && l.subject === s).length;
          return <button key={s} className={i === front ? "on" : ""} style={{ width: W, transform: `rotateY(${(i * 360) / N}deg) translateZ(${APO}px)` }} onClick={() => { if (!drag.current?.moved) onPick(s); }}><b>{s}</b><small>{n ? `${n} lecture${n === 1 ? "" : "s"}` : "empty"}</small></button>;
        })}
      </div>
      <p className="sd-orbit-t">{SUBJECTS[front]} · click to open · drag to spin</p>
    </div>
  );
}
