import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { MONTHS, WEEKDAYS, daysIn, iso, parse, type Kind } from "./data";

const C = 300;
const KIND_COLOR: Record<Kind, string> = { exam: "#d6b06a", assignment: "#8b929c", lecture: "#4d535c", personal: "#4d535c" };

type Props = {
  year: number; month: number; selected: string; today: string;
  kindsByDate: Record<string, Kind[]>;
  onSelect: (date: string) => void;
  onMonth: (delta: number) => void;
};

function Clock() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setT(new Date()), 1000); return () => clearInterval(id); }, []);
  const p = (n: number) => String(n).padStart(2, "0");
  return <text x={C} y={C + 108} textAnchor="middle" className="kr-dial-clock">{p(t.getHours())}:{p(t.getMinutes())}:{p(t.getSeconds())}</text>;
}

/** Month dial: drag the ring (or click a numeral) to spin to a day. The numeral under the brass pointer is the selected date. */
export function Dial({ year, month, selected, today, kindsByDate, onSelect, onMonth }: Props) {
  const N = daysIn(year, month);
  const step = 360 / N;
  const ring = useRef<SVGGElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const rot = useRef({ v: 0 });
  const idxRef = useRef(0);
  const drag = useRef<{ last: number; moved: number; id: number } | null>(null);
  const selIdx = Math.max(0, Math.min(N - 1, parse(selected).getDate() - 1));
  const [shown, setShown] = useState(selIdx);
  const odd = useRef(false);
  const lo = -(N - 1) * step;

  const apply = () => {
    ring.current?.setAttribute("transform", `rotate(${rot.current.v} ${C} ${C})`);
    ring.current?.querySelectorAll<SVGGElement>(".kr-d").forEach((el, i) => {
      const a = Math.abs(((i * step + rot.current.v + 540) % 360) - 180); // 180 = at the pointer
      el.style.opacity = String(Math.max(0.14, 1 - a / 110));
    });
  };
  const dateAt = (i: number) => iso(new Date(year, month, i + 1));
  const settle = (i: number, from: "user" | "ext") => {
    gsap.to(rot.current, {
      v: -i * step, duration: 0.5, ease: "power3.out", onUpdate: () => {
        apply();
        const idx = Math.round(-rot.current.v / step);
        if (idx !== idxRef.current && from === "ext") { idxRef.current = idx; setShown(idx); sfx.kTick((odd.current = !odd.current)); }
      },
    });
  };

  // follow an external selection (month grid, reminders, keyboard)
  useEffect(() => {
    if (selIdx !== idxRef.current) { idxRef.current = selIdx; gsap.killTweensOf(rot.current); settle(selIdx, "ext"); setShown(selIdx); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selIdx, N]);

  // entering a new month: spin the new ring in
  useEffect(() => {
    gsap.killTweensOf(rot.current);
    rot.current.v = -selIdx * step - 140;
    idxRef.current = selIdx;
    setShown(selIdx);
    gsap.to(rot.current, { v: -selIdx * step, duration: 1.1, ease: "expo.out", onUpdate: apply });
    gsap.fromTo(svg.current!.querySelector(".kr-numerals"), { opacity: 0 }, { opacity: 1, duration: 0.5 });
    sfx.kWind(6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month]);

  const angleOf = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  const down = (e: React.PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    gsap.killTweensOf(rot.current);
    drag.current = { last: angleOf(e), moved: 0, id: e.pointerId };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const a = angleOf(e);
    let delta = a - d.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.last = a;
    d.moved += Math.abs(delta);
    rot.current.v = Math.max(lo, Math.min(0, rot.current.v + delta));
    apply();
    const idx = Math.round(-rot.current.v / step);
    if (idx !== idxRef.current) { idxRef.current = idx; setShown(idx); sfx.kTick((odd.current = !odd.current)); onSelect(dateAt(idx)); }
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved < 3) { // a click: spin to the numeral under the pointer
      const el = document.elementsFromPoint(e.clientX, e.clientY).find((n) => (n as HTMLElement).dataset?.day) as HTMLElement | undefined;
      if (el) { const i = Number(el.dataset.day); idxRef.current = i; setShown(i); onSelect(dateAt(i)); settle(i, "user"); sfx.kClunk(true); }
    } else settle(idxRef.current, "user");
  };

  // dial tilts toward the pointer
  const tilt = (e: React.PointerEvent) => {
    if (drag.current) return;
    const r = wrap.current!.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    wrap.current!.style.transform = `perspective(1100px) rotateX(${(-ny * 7).toFixed(2)}deg) rotateY(${(nx * 9).toFixed(2)}deg)`;
  };
  const untilt = () => { if (wrap.current) wrap.current.style.transform = "perspective(1100px) rotateX(0) rotateY(0)"; };

    const minor = useMemo(() => Array.from({ length: N }, (_, i) => { const a = ((i * step - 90) * Math.PI) / 180; return `M${C + Math.cos(a) * 270} ${C + Math.sin(a) * 270}L${C + Math.cos(a) * 280} ${C + Math.sin(a) * 280}`; }).join(""), [N, step]);
  const sel = parse(selected);

  return (
    <div className="kr-dial" ref={wrap} onPointerMove={tilt} onPointerLeave={untilt}>
      <svg ref={svg} viewBox="0 0 600 600" role="slider" aria-label="Month dial" aria-valuemin={1} aria-valuemax={N} aria-valuenow={shown + 1} aria-valuetext={`${MONTHS[month]} ${shown + 1}`} tabIndex={0}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); if (shown < N - 1) onSelect(dateAt(shown + 1)); } if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); if (shown > 0) onSelect(dateAt(shown - 1)); } }}>
        <circle cx={C} cy={C} r={290} className="kr-disc" />
        <circle cx={C} cy={C} r={262} className="kr-hair" />
        <circle cx={C} cy={C} r={168} className="kr-hair" />
        <g ref={ring} className="kr-ring" transform={`rotate(0 ${C} ${C})`}>
          <path d={minor} className="kr-tick" />
          <g className="kr-numerals">
            {Array.from({ length: N }, (_, i) => {
              const a = i * step;
              const d = iso(new Date(year, month, i + 1));
              const kinds = kindsByDate[d] ?? [];
              return (
                <g key={i} transform={`rotate(${a} ${C} ${C})`} data-day={i} className={`kr-d ${i === shown ? "on" : ""} ${d === today ? "today" : ""}`}>
                  <circle cx={C} cy={C - 222} r={20} className="kr-hit" data-day={i} />
                  <text x={C} y={C - 217} textAnchor="middle" className="kr-num" data-day={i}>{i + 1}</text>
                  {d === today && <circle cx={C} cy={C - 244} r={2.6} className="kr-today" />}
                  {kinds.slice(0, 3).map((k, j, arr) => <circle key={j} cx={C + (j - (arr.length - 1) / 2) * 7} cy={C - 196} r={2.2} fill={KIND_COLOR[k]} />)}
                </g>
              );
            })}
          </g>
        </g>
        <path d={`M${C - 7} 6 L${C + 7} 6 L${C} 20 Z`} className="kr-pointer" />
        <text x={C} y={C - 66} textAnchor="middle" className="kr-dial-wd">{WEEKDAYS[sel.getDay()].toUpperCase()}</text>
        <text x={C} y={C + 28} textAnchor="middle" className="kr-dial-day">{sel.getDate()}</text>
        <text x={C} y={C + 70} textAnchor="middle" className="kr-dial-mo">{MONTHS[month].toUpperCase()} {year}</text>
        <Clock />
      </svg>
      <div className="kr-crowns">
        <button onClick={() => onMonth(-1)} aria-label="Previous month">‹</button>
        <button onClick={() => onMonth(1)} aria-label="Next month">›</button>
      </div>
    </div>
  );
}
