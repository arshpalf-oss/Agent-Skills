import { useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { TONES, type Tone } from "./quillData";

const N = TONES.length, W = 150, APO = Math.round(W / 2 / Math.tan(Math.PI / N));
/** A 3D drum of six tone cards. Click a card to stamp that tone, or drag the drum to look around. */
export function ToneDrum({ value, onChange }: { value: Tone; onChange: (t: Tone) => void }) {
  const idx = TONES.findIndex((t) => t.id === value);
  const [off, setOff] = useState(0); // drag offset in degrees
  const drag = useRef<{ x: number; o: number; moved: boolean } | null>(null);
  const base = -idx * (360 / N);
  return (
    <div className="ql-drum" onPointerDown={(e) => { drag.current = { x: e.clientX, o: off, moved: false }; }}
      onPointerMove={(e) => { const d = drag.current; if (d) { if (!d.moved && Math.abs(e.clientX - d.x) > 4) { d.moved = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } setOff(Math.max(-60, Math.min(60, d.o + (e.clientX - d.x) * 0.3))); } }}
      onPointerUp={() => { const d = drag.current; drag.current = null; setOff(0); }}>
      <div className="ql-drum-s" style={{ transform: `translateZ(-${APO}px) rotateY(${base + off}deg)` }}>
        {TONES.map((t, i) => (
          <button key={t.id} className={t.id === value ? "on" : ""} style={{ width: W, transform: `rotateY(${(i * 360) / N}deg) translateZ(${APO}px)` }}
            onClick={() => { if (!drag.current?.moved && t.id !== value) { sfx.qStamp(); onChange(t.id); } }} aria-pressed={t.id === value}>
            <b>{t.name}</b><small>{t.hint}</small>
          </button>
        ))}
      </div>
      <div className="ql-drum-nav">
        <button className="ql-btn sm" onClick={() => { sfx.qStamp(); onChange(TONES[(idx + N - 1) % N].id); }} aria-label="Previous tone">‹</button>
        <span>{TONES[idx].name}</span>
        <button className="ql-btn sm" onClick={() => { sfx.qStamp(); onChange(TONES[(idx + 1) % N].id); }} aria-label="Next tone">›</button>
      </div>
    </div>
  );
}
