import { useRef, useState } from "react";
import { sfx } from "../lib/audio";

/** Draggable rotary knob (also arrow keys). Value 0..1 = core energy: spin speed, noise, drone brightness. */
export function Dial({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const drag = useRef<{ y: number; v: number } | null>(null);
  const last = useRef(Math.round(value * 20));
  const [active, setActive] = useState(false);
  const angle = -135 + value * 270;

  const set = (v: number) => {
    const c = Math.min(1, Math.max(0, v));
    const step = Math.round(c * 20);
    if (step !== last.current) {
      last.current = step;
      sfx.tick(0.8 + c * 0.8);
    }
    onChange(c);
  };

  return (
    <div className="dial-wrap">
      <div
        className={`dial ${active ? "on" : ""}`}
        role="slider"
        tabIndex={0}
        aria-label="Core energy"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, v: value };
          setActive(true);
        }}
        onPointerMove={(e) => {
          if (drag.current) set(drag.current.v + (drag.current.y - e.clientY) / 160);
        }}
        onPointerUp={() => {
          drag.current = null;
          setActive(false);
        }}
        onWheel={(e) => set(value - e.deltaY / 1200)}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowRight") set(value + 0.05);
          if (e.key === "ArrowDown" || e.key === "ArrowLeft") set(value - 0.05);
        }}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {Array.from({ length: 21 }, (_, i) => {
            const a = ((-135 + i * 13.5) * Math.PI) / 180;
            const lit = i / 20 <= value + 0.001;
            return (
              <line
                key={i}
                x1={50 + Math.sin(a) * 41}
                y1={50 - Math.cos(a) * 41}
                x2={50 + Math.sin(a) * (i % 5 ? 46 : 49)}
                y2={50 - Math.cos(a) * (i % 5 ? 46 : 49)}
                stroke={lit ? "#fff" : "rgba(255,255,255,.22)"}
                strokeWidth={i % 5 ? 1 : 1.6}
              />
            );
          })}
          <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "50px 50px" }} className="knob-g">
            <circle cx="50" cy="50" r="32" fill="#0a0a0a" stroke="rgba(255,255,255,.5)" />
            <circle cx="50" cy="50" r="24" fill="none" stroke="rgba(255,255,255,.12)" />
            <line x1="50" y1="24" x2="50" y2="36" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </svg>
      </div>
      <div className="dial-read">
        <span className="mono dim">ENERGY</span>
        <span className="mono big">{String(Math.round(value * 100)).padStart(3, "0")}</span>
      </div>
    </div>
  );
}
