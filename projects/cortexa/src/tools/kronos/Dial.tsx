import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { reducedMotion } from "../../lib/motion";
import { MONTHS, WEEKDAYS, daysIn, iso, parse, type Kind } from "./data";
import { TRAIL_COLORS, TRAIL_STYLES, type Trail } from "./trail";

/* Golden-ratio dial: a 480 x 777 golden rectangle tiled by squares, a quarter-arc spiral through them.
   Days run along the first four arcs; the live hands pivot at the spiral's eye. */
const OFF = { x: 10, y: 11 };
const ARCS: { c: [number, number]; r: number; a0: number }[] = [
  { c: [0, 480], r: 480, a0: -90 }, { c: [183, 480], r: 297, a0: 0 }, { c: [183, 594], r: 183, a0: 90 }, { c: [114, 594], r: 114, a0: 180 },
  { c: [114, 549], r: 69, a0: 270 }, { c: [138, 549], r: 45, a0: 0 }, { c: [138, 570], r: 24, a0: 90 },
];
const SPIRAL = "M0 0A480 480 0 0 1 480 480A297 297 0 0 1 183 777A183 183 0 0 1 0 594A114 114 0 0 1 114 480A69 69 0 0 1 183 549A45 45 0 0 1 138 594A24 24 0 0 1 114 570";
const LINES = "M0 480H480M183 480V777M0 594H183M114 480V594M114 549H183M138 549V594M114 570H138M0 0L480 777M480 0L0 777";
const DATE_ARCS = 4;
const LTOT = ARCS.slice(0, DATE_ARCS).reduce((a, x) => a + (x.r * Math.PI) / 2, 0);
const PIVOT: [number, number] = [128, 574];
const VW = 500, VH = 800;

/** Point on the spiral at arc-length s, pushed `inward` toward the arc's centre (negative = outward). */
function pointAt(s: number, inward = 0): [number, number] {
  let rest = Math.max(0, s);
  for (let i = 0; i < ARCS.length; i++) {
    const a = ARCS[i];
    const len = (a.r * Math.PI) / 2;
    if (rest <= len || i === ARCS.length - 1) {
      const ang = ((a.a0 + (Math.min(rest, len) / len) * 90) * Math.PI) / 180;
      const r = a.r - inward;
      return [a.c[0] + Math.cos(ang) * r + OFF.x, a.c[1] + Math.sin(ang) * r + OFF.y];
    }
    rest -= len;
  }
  return [0, 0];
}
const dateS = (i: number, n: number) => ((i + 0.5) / n) * LTOT;

type Props = {
  year: number; month: number; selected: string; today: string; paused?: boolean;
  kindsByDate: Record<string, Kind[]>; trail: Trail; onTrail: (p: Partial<Trail>) => void;
  onSelect: (date: string) => void; onMonth: (delta: number) => void;
};

export function Dial({ year, month, selected, today, kindsByDate, trail, onTrail, onSelect, onMonth }: Props) {
  const N = daysIn(year, month);
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const trailMain = useRef<SVGPathElement>(null);
  const trailGlow = useRef<SVGPathElement>(null);
  const trailHead = useRef<SVGCircleElement>(null);
  const segs = useRef<(SVGPathElement | null)[]>([]);
  const wedge = useRef<SVGPathElement>(null);
  const prog = useRef({ p: 0 });
  const [panel, setPanel] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const first = useRef(true);

  const idxOf = (d: string) => { const p = parse(d); return p.getFullYear() === year && p.getMonth() === month ? p.getDate() - 1 : -1; };
  const sel = Math.max(0, Math.min(N - 1, idxOf(selected) < 0 ? 0 : idxOf(selected)));
  const todayIdx = (() => { const p = parse(today); if (p.getFullYear() === year && p.getMonth() === month) return p.getDate() - 1; return new Date(year, month, 1) < p ? N - 1 : -1; })();
  const target = trail.reach === "today" ? todayIdx : sel;
  const dateAt = (i: number) => iso(new Date(year, month, i + 1));
  const dayPts = useMemo(() => Array.from({ length: N }, (_, i) => dateS(i, N)), [N]);

  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);

  /* ---- trail ---- */
  const draw = useCallback((p: number) => {
    const main = trailMain.current, head = trailHead.current;
    if (!main || !head) return;
    const pts: [number, number][] = [];
    for (let s = 0; s <= p; s += 3) pts.push(pointAt(s));
    pts.push(pointAt(p));
    const d = pts.length > 1 ? "M" + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L") : "";
    main.setAttribute("d", trail.style === "comet" ? "" : d);
    trailGlow.current?.setAttribute("d", trail.style === "glow" ? d : "");
    if (trail.style === "comet") {
      const n = segs.current.length;
      const per = Math.max(1, Math.ceil(pts.length / n));
      segs.current.forEach((sg, k) => {
        if (!sg) return;
        const part = pts.slice(k * per, Math.min(pts.length, (k + 1) * per + 1));
        const t = (k + 1) / n;
        sg.setAttribute("d", part.length > 1 ? "M" + part.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L") : "");
        sg.setAttribute("stroke-opacity", String(Math.pow(t, 1.6)));
        sg.setAttribute("stroke-width", String(trail.width * (0.3 + 0.7 * t)));
      });
    } else segs.current.forEach((sg) => sg?.setAttribute("d", ""));
    const last = pts[pts.length - 1];
    head.setAttribute("cx", String(last[0])); head.setAttribute("cy", String(last[1]));
    head.setAttribute("opacity", p > 2 ? "1" : "0");
    // wedge from the pivot, along the arc, back to the pivot
    wedge.current?.setAttribute("d", trail.wedge && pts.length > 2 ? `M${PIVOT[0]} ${PIVOT[1]}L` + pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1).map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L") + "Z" : "");
  }, [trail.style, trail.width, trail.wedge]);

  useEffect(() => {
    const to = target < 0 ? 0 : dayPts[target];
    gsap.killTweensOf(prog.current);
    if (reducedMotion()) { prog.current.p = to; draw(to); return; }
    if (first.current) prog.current.p = 0;
    gsap.to(prog.current, { p: to, duration: first.current ? 1.4 : 0.85, ease: "power3.out", onUpdate: () => draw(prog.current.p) });
    return () => { gsap.killTweensOf(prog.current); };
  }, [target, dayPts, draw, year, month]);

  /* ---- date zoom on selection ---- */
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reducedMotion() || !svg.current) return;
    const [x, y] = pointAt(dayPts[sel], 20);
    const ctx = gsap.context(() => {
      gsap.fromTo(".kr-sp-g", { scale: 1.07, svgOrigin: `${x} ${y}` }, { scale: 1, duration: 0.8, ease: "expo.out" });
      gsap.fromTo(".kr-burst", { attr: { cx: x, cy: y, r: 5 }, opacity: 0.9 }, { attr: { cx: x, cy: y, r: 46 }, opacity: 0, duration: 0.8, ease: "power2.out" });
      gsap.fromTo(".kr-selnum", { scale: 0.4, svgOrigin: `${x} ${y}` }, { scale: 1, duration: 0.7, ease: "back.out(2.2)" });
      gsap.fromTo(".kr-bigdate", { scale: 1.6, opacity: 0, transformOrigin: "50% 60%" }, { scale: 1, opacity: 1, duration: 0.65, ease: "expo.out" });
    }, svg.current);
    return () => ctx.revert();
  }, [sel, dayPts]);

  /* ---- pointer: scrub along the spiral, and drag pieces ---- */
  const toSvg = (cx: number, cy: number) => { const r = stage.current!.getBoundingClientRect(); return [((cx - r.left) / r.width) * VW, ((cy - r.top) / r.height) * VH] as const; };
  const nearest = (cx: number, cy: number, maxD = Infinity) => {
    const [X, Y] = toSvg(cx, cy);
    let best = -1, bd = maxD;
    dayPts.forEach((s, i) => { const [x, y] = pointAt(s, 0); const dd = Math.hypot(x - X, y - Y); if (dd < bd) { bd = dd; best = i; } });
    return best;
  };
  const scrub = useRef(false);
  const pick = (i: number) => { if (i >= 0 && i !== sel) { sfx.kTick(i % 2 === 0); onSelect(dateAt(i)); } };
  const down = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest("button")) return; scrub.current = true; (e.currentTarget as Element).setPointerCapture(e.pointerId); pick(nearest(e.clientX, e.clientY, 90)); };
  const move = (e: React.PointerEvent) => { if (scrub.current) pick(nearest(e.clientX, e.clientY, 140)); };
  const up = () => { scrub.current = false; };

  /* ---- render ---- */
  const [selX, selY] = pointAt(dayPts[sel], 0);
  const [selNX, selNY] = pointAt(dayPts[sel], 20);
  const hr = ((now.getHours() % 12) + now.getMinutes() / 60) * 30, mn = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const hand = (deg: number, len: number) => `${PIVOT[0] + Math.sin((deg * Math.PI) / 180) * len} ${PIVOT[1] - Math.cos((deg * Math.PI) / 180) * len}`;
  const selD = parse(selected);
  const trailStroke = { stroke: trail.color, strokeWidth: trail.width, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  const dash = trail.style === "dashed" ? `${trail.width * 3} ${trail.width * 2.4}` : trail.style === "dotted" ? `0.1 ${trail.width * 2.6}` : undefined;
  const flowing = trail.flow && (trail.style === "dashed" || trail.style === "dotted");

  return (
    <div className="kr-gd">
      <div className="kr-gd-stage" ref={stage} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} role="slider" aria-label="Month dial" aria-valuemin={1} aria-valuemax={N} aria-valuenow={sel + 1} aria-valuetext={`${MONTHS[month]} ${sel + 1}`} tabIndex={0}
          onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); if (sel < N - 1) onSelect(dateAt(sel + 1)); } if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); if (sel > 0) onSelect(dateAt(sel - 1)); } }}>
          <defs>
            <filter id="kr-glowf" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" /></filter>
          </defs>
          <g className="kr-sp-g">
            <g transform={`translate(${OFF.x} ${OFF.y})`}>
              <rect width="480" height="777" className="kr-frame" />
              <path d={LINES} className="kr-grid-l" />
              <path d={SPIRAL} className="kr-spiral" />
              <circle cx={PIVOT[0] - OFF.x} cy={PIVOT[1] - OFF.y} r="18" className="kr-eye" />
            </g>
            <path ref={wedge} className="kr-wedge" />
            <path ref={trailGlow} {...trailStroke} strokeWidth={trail.width * 3.2} opacity=".6" filter="url(#kr-glowf)" />
            <path ref={trailMain} {...trailStroke} strokeDasharray={dash} className={flowing ? "kr-flow" : ""} />
            {Array.from({ length: 28 }, (_, k) => <path key={k} ref={(el) => { segs.current[k] = el; }} {...trailStroke} />)}
            <circle ref={trailHead} r={trail.width * 1.7 + 2} fill={trail.color} className="kr-head" />
            {/* dates */}
            {dayPts.map((s, i) => {
              const d = dateAt(i);
              const [x, y] = pointAt(s, 22);
              const [dx, dy] = pointAt(s, -9);
              const kinds = kindsByDate[d] ?? [];
              const big = i === sel;
              return (
                <g key={i} className={`kr-dd ${big ? "on" : ""} ${i === todayIdx ? "today" : ""}`}>
                  {kinds.length > 0 && <circle cx={dx} cy={dy} r={kinds.includes("exam") ? 3.2 : 2.2} className={kinds.includes("exam") ? "kr-dot hot" : "kr-dot"} />}
                  <text x={x} y={y + 4} textAnchor="middle" className={big ? "kr-selnum" : "kr-numt"}>{i + 1}</text>
                </g>
              );
            })}
            <circle className="kr-burst" cx="0" cy="0" r="5" fill="none" />
            {/* pointer to the selected date + live hands */}
            <line x1={PIVOT[0]} y1={PIVOT[1]} x2={selX} y2={selY} className="kr-sweep" />
            <circle cx={selX} cy={selY} r="4.5" className="kr-sweepdot" />
            <circle cx={selNX} cy={selNY} r="17" className="kr-selring" />
            <path d={`M${PIVOT[0]} ${PIVOT[1]}L${hand(hr, 62)}`} className="kr-hand h" />
            <path d={`M${PIVOT[0]} ${PIVOT[1]}L${hand(mn, 96)}`} className="kr-hand m" />
            <circle cx={PIVOT[0]} cy={PIVOT[1]} r="5" className="kr-pin" />
          </g>
          <text x="22" y="778" className="kr-cap">φ 1.618</text>
          <text x="478" y="30" textAnchor="end" className="kr-cap">{String(selD.getDate()).padStart(2, "0")}·{String(month + 1).padStart(2, "0")}·{year}</text>
          <text x="478" y="742" textAnchor="end" className="kr-bigdate">{selD.getDate()}</text>
          <text x="478" y="778" textAnchor="end" className="kr-cap">{WEEKDAYS[selD.getDay()].toUpperCase()} · {MONTHS[month].toUpperCase()}</text>
        </svg>
      </div>

      <div className="kr-gd-ctl">
        <button onClick={() => onMonth(-1)} aria-label="Previous month">‹</button>
        <span className="kr-mono">{MONTHS[month].slice(0, 3).toUpperCase()} {year}</span>
        <button onClick={() => onMonth(1)} aria-label="Next month">›</button>
        <button className="kr-trailbtn" onClick={() => setPanel((v) => !v)} aria-expanded={panel}><i style={{ background: trail.color }} />Trail</button>
      </div>
      {panel && (
        <div className="kr-trailpanel" role="dialog" aria-label="Customise trail">
          <p className="kr-eyebrow">Trail</p>
          <div className="kr-sw-row">{TRAIL_COLORS.map((c) => <button key={c} className={trail.color === c ? "on" : ""} style={{ background: c }} aria-label={`Colour ${c}`} onClick={() => onTrail({ color: c })} />)}<input type="color" value={trail.color} onChange={(e) => onTrail({ color: e.target.value })} aria-label="Custom colour" /></div>
          <div className="kr-seg">{TRAIL_STYLES.map((s) => <button key={s.id} className={trail.style === s.id ? "on" : ""} onClick={() => onTrail({ style: s.id })}>{s.label}</button>)}</div>
          <label className="kr-rng">Width<input type="range" min="1.5" max="8" step="0.5" value={trail.width} onChange={(e) => onTrail({ width: Number(e.target.value) })} /></label>
          <div className="kr-seg"><button className={trail.reach === "selected" ? "on" : ""} onClick={() => onTrail({ reach: "selected" })}>To selected</button><button className={trail.reach === "today" ? "on" : ""} onClick={() => onTrail({ reach: "today" })}>To today</button></div>
          <label className="kr-check"><input type="checkbox" checked={trail.flow} onChange={(e) => onTrail({ flow: e.target.checked })} /> Flowing motion</label>
          <label className="kr-check"><input type="checkbox" checked={trail.wedge} onChange={(e) => onTrail({ wedge: e.target.checked })} /> Month sweep fill</label>
        </div>
      )}
    </div>
  );
}
