import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { MONTHS, WEEKDAYS, daysIn, iso, parse, type Kind } from "./data";

const C = 300;
const KIND_COLOR: Record<Kind, string> = { exam: "#9b2d20", assignment: "#a9672a", lecture: "#3f5f73", personal: "#4b6b3a" };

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
  return <text x={C} y={C + 138} textAnchor="middle" className="kr-dial-clock">{p(t.getHours())}:{p(t.getMinutes())}:{p(t.getSeconds())}</text>;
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

  const apply = () => { ring.current?.setAttribute("transform", `rotate(${rot.current.v} ${C} ${C})`); };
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

  const knurl = useMemo(() => Array.from({ length: 180 }, (_, i) => { const a = (i / 180) * Math.PI * 2; return `M${C + Math.cos(a) * 279} ${C + Math.sin(a) * 279}L${C + Math.cos(a) * 291} ${C + Math.sin(a) * 291}`; }).join(""), []);
  const minor = useMemo(() => Array.from({ length: N }, (_, i) => { const a = ((i * step - 90) * Math.PI) / 180; return `M${C + Math.cos(a) * 262} ${C + Math.sin(a) * 262}L${C + Math.cos(a) * 271} ${C + Math.sin(a) * 271}`; }).join(""), [N, step]);
  const sel = parse(selected);

  return (
    <div className="kr-dial" ref={wrap} onPointerMove={tilt} onPointerLeave={untilt}>
      <svg ref={svg} viewBox="0 0 600 600" role="slider" aria-label="Month dial" aria-valuemin={1} aria-valuemax={N} aria-valuenow={shown + 1} aria-valuetext={`${MONTHS[month]} ${shown + 1}`} tabIndex={0}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); if (shown < N - 1) onSelect(dateAt(shown + 1)); } if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); if (shown > 0) onSelect(dateAt(shown - 1)); } }}>
        <defs>
          <radialGradient id="kr-enamel" cx="50%" cy="42%" r="62%"><stop offset="0" stopColor="#f7f0de" /><stop offset=".7" stopColor="#ece1c8" /><stop offset="1" stopColor="#d6c7a4" /></radialGradient>
          <linearGradient id="kr-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2d58f" /><stop offset=".35" stopColor="#b98a3e" /><stop offset=".7" stopColor="#e6c277" /><stop offset="1" stopColor="#7d5a22" /></linearGradient>
          <radialGradient id="kr-glass" cx="35%" cy="25%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <filter id="kr-shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#000" floodOpacity=".6" /></filter>
        </defs>
        <circle cx={C} cy={C} r={294} fill="url(#kr-brass)" filter="url(#kr-shadow)" />
        <path d={knurl} stroke="#5d4217" strokeWidth="1.4" opacity=".55" />
        <circle cx={C} cy={C} r={276} fill="#3b2a12" />
        <circle cx={C} cy={C} r={272} fill="url(#kr-enamel)" />
        <circle cx={C} cy={C} r={172} fill="none" stroke="#b9a77f" strokeWidth="1" />
        <circle cx={C} cy={C} r={168} fill="none" stroke="#b9a77f" strokeWidth=".6" strokeDasharray="2 5" />
        <g ref={ring} className="kr-ring" transform={`rotate(0 ${C} ${C})`}>
          <path d={minor} stroke="#6f5b34" strokeWidth="1.5" transform={`rotate(0)`} />
          <g className="kr-numerals">
            {Array.from({ length: N }, (_, i) => {
              const a = i * step;
              const d = iso(new Date(year, month, i + 1));
              const kinds = kindsByDate[d] ?? [];
              const wk = new Date(year, month, i + 1).getDay();
              return (
                <g key={i} transform={`rotate(${a} ${C} ${C})`} data-day={i} className={`kr-d ${i === shown ? "on" : ""} ${d === today ? "today" : ""}`}>
                  <circle cx={C} cy={C - 226} r={22} className="kr-hit" data-day={i} />
                  {d === today && <circle cx={C} cy={C - 226} r={21} className="kr-today" />}
                  <text x={C} y={C - 218} textAnchor="middle" className={wk === 0 ? "kr-num sun" : "kr-num"} data-day={i}>{i + 1}</text>
                  {kinds.slice(0, 3).map((k, j, arr) => <circle key={j} cx={C + (j - (arr.length - 1) / 2) * 9} cy={C - 194} r={3.4} fill={KIND_COLOR[k]} />)}
                </g>
              );
            })}
          </g>
        </g>
        {/* fixed brass pointer and window */}
        <path d={`M${C - 15} 22 L${C + 15} 22 L${C} 58 Z`} fill="url(#kr-brass)" stroke="#5d4217" strokeWidth="1.5" />
        <circle cx={C} cy={C} r={150} fill="#fbf6e8" stroke="url(#kr-brass)" strokeWidth="5" />
        <circle cx={C} cy={C} r={142} fill="none" stroke="#c8b78e" strokeWidth=".8" />
        <text x={C} y={C - 70} textAnchor="middle" className="kr-dial-wd">{WEEKDAYS[sel.getDay()].toUpperCase()}</text>
        <text x={C} y={C + 32} textAnchor="middle" className="kr-dial-day">{sel.getDate()}</text>
        <text x={C} y={C + 76} textAnchor="middle" className="kr-dial-mo">{MONTHS[month]} {year}</text>
        <Clock />
        <circle cx={C} cy={C} r={294} fill="url(#kr-glass)" pointerEvents="none" />
      </svg>
      <div className="kr-crowns">
        <button onClick={() => { onMonth(-1); }} aria-label="Previous month"><span>‹</span></button>
        <button onClick={() => { onMonth(1); }} aria-label="Next month"><span>›</span></button>
      </div>
    </div>
  );
}
