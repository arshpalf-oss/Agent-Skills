import { useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { FORMATS, type Format } from "./forgeData";

/** A 3D ring of the five formats. Drag to spin, click a plate or use the arrows. */
export function FormatRing({ value, onChange }: { value: Format; onChange: (f: Format) => void }) {
  const idx = FORMATS.findIndex((f) => f.id === value);
  const [rot, setRot] = useState(-idx * 72);
  const drag = useRef<{ x: number; r: number; moved: boolean } | null>(null);
  const snap = (r: number) => { const i = ((Math.round(-r / 72) % 5) + 5) % 5; setRot(-Math.round(-r / 72) * 72); if (FORMATS[i].id !== value) { sfx.fClank(); onChange(FORMATS[i].id); } };
  const step = (d: number) => snap(rot - d * 72);
  return (
    <div className="fg-ring" role="radiogroup" aria-label="Output format"
      onPointerDown={(e) => { drag.current = { x: e.clientX, r: rot, moved: false }; }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) > 4) { d.moved = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } if (d.moved) { setRot(d.r + dx * 0.5); sfx.fCrank(Math.round(dx / 12)); } }}
      onPointerUp={() => { const d = drag.current; drag.current = null; if (d?.moved) snap(rot); }}>
      <div className="fg-ring-3d" style={{ transform: `translateZ(-150px) rotateY(${rot}deg)` }}>
        {FORMATS.map((f, i) => (
          <button key={f.id} role="radio" aria-checked={f.id === value} className={`fg-plate ${f.id === value ? "on" : ""}`} style={{ transform: `rotateY(${i * 72}deg) translateZ(150px)` }}
            onClick={() => { if (!drag.current?.moved) { const t = -i * 72; setRot(t + Math.round((rot - t) / 360) * 360); sfx.fClank(); onChange(f.id); } }}>
            <div className="fg-ico" aria-hidden="true"><i /><i /><i /><u>{f.ext}</u></div><span>{f.name}</span><small>{f.hint}</small>
          </button>
        ))}
      </div>
      <button className="fg-arrow l" aria-label="Previous format" onClick={() => step(-1)}>‹</button>
      <button className="fg-arrow r" aria-label="Next format" onClick={() => step(1)}>›</button>
    </div>
  );
}
