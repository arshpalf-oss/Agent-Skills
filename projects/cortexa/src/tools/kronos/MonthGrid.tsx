import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { reducedMotion } from "../../lib/motion";
import { Chess3D, type SceneItem } from "./Chess3D";
import { MONTHS, daysIn, iso, type Kind, type Task } from "./data";
import type { Mark } from "./marks";
import { PIECES, type PieceType } from "./pieces";
import { Scroll } from "./ScrollNote";
import type { Trail } from "./trail";

type Props = {
  year: number; month: number; selected: string; today: string; tasks: Task[]; marks: Record<string, Mark>; trail: Trail; paused: boolean; chess?: boolean;
  onSelect: (d: string) => void; onMonth: (n: number) => void; onPlace: (date: string, piece: PieceType) => void;
};
const HEAD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
type Rect = { x: number; y: number; w: number; h: number };

/** Month calendar. Clicking a date zooms it in; the trail runs from the 1st to the date; chess bookmarks are dragged
 *  from the tray onto a date and, on hover, rise and unroll their note. */
export function MonthGrid({ year, month, selected, today, tasks, marks, trail, paused, chess = true, onSelect, onMonth, onPlace }: Props) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const N = daysIn(year, month);
  const cells = useMemo(() => Array.from({ length: Math.ceil((lead + N) / 7) * 7 }, (_, i) => {
    const n = i - lead + 1;
    return n < 1 || n > N ? null : iso(new Date(year, month, n));
  }), [lead, N, year, month]);
  const box = useRef<HTMLDivElement>(null);
  const gridEl = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneItem[]>([]);
  const [rects, setRects] = useState<Record<string, Rect>>({});
  const [size, setSize] = useState({ w: 0, h: 0, trayY: 0, trayX: 0, trayW: 0 });
  const [hover, setHover] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ piece: PieceType; x: number; y: number; over: string | null } | null>(null);
  const hoverT = useRef(0);
  const by = (d: string) => tasks.filter((t) => t.date === d);
  const end = trail.reach === "today" ? today : selected;
  const endIn = end.slice(0, 7) === `${year}-${String(month + 1).padStart(2, "0")}` ? end : end < `${year}-${String(month + 1).padStart(2, "0")}` ? "" : iso(new Date(year, month, N));

  // measure every cell relative to the wrapper
  const measure = useCallback(() => {
    const b = box.current, g = gridEl.current;
    if (!b || !g) return;
    const bb = b.getBoundingClientRect();
    const r: Record<string, Rect> = {};
    g.querySelectorAll<HTMLElement>("[data-d]").forEach((c) => { const q = c.getBoundingClientRect(); r[c.dataset.d!] = { x: q.left - bb.left, y: q.top - bb.top, w: q.width, h: q.height }; });
    const tray = b.querySelector<HTMLElement>(".kr-tray");
    setRects(r);
    const tb = tray?.getBoundingClientRect();
    setSize({ w: bb.width, h: bb.height, trayY: tb ? tb.top - bb.top : bb.height - 90, trayX: tb ? tb.left - bb.left : 0, trayW: tb ? tb.width : bb.width });
  }, []);
  useLayoutEffect(() => { measure(); }, [measure, year, month, cells.length]);
  useEffect(() => { const ro = new ResizeObserver(measure); box.current && ro.observe(box.current); return () => ro.disconnect(); }, [measure]);

  /* 3D scene: tray pieces, bookmarks standing on their dates, and the piece being dragged */
  useEffect(() => {
    if (!chess) { scene.current = []; return; }
    const out: SceneItem[] = [];
    const trayTop = size.trayY;
    PIECES.forEach((p, i) => out.push({ id: "tray-" + p.id, type: p.id, x: size.trayX + size.trayW * ((i + 0.5) / PIECES.length), y: trayTop + 58, h: 52, lift: 0, spin: true }));
    Object.entries(marks).forEach(([d, m]) => {
      const r = rects[d]; if (!r) return;
      const on = hover === d;
      out.push({ id: "mark-" + d, type: m.piece, x: r.x + r.w - Math.max(14, Math.min(r.h * 0.2, 20)) - 6, y: r.y + r.h - 7, h: Math.max(26, Math.min(r.h * 0.5, 40)), lift: on ? 1 : 0, glow: on });
    });
    if (drag) out.push({ id: "ghost", type: drag.piece, x: drag.x, y: drag.y + 22, h: 60, lift: 0.4, ghost: true, spin: true });
    scene.current = out;
  }, [chess, marks, rects, size, hover, drag]);

  /* trail: one segment per pair of neighbouring dates, drawn along the lower edge of the cells, revealed in order */
  const segs = useMemo(() => {
    if (!endIn) return [] as { a: Rect; b: Rect; d: string }[];
    const out: { a: Rect; b: Rect; d: string }[] = [];
    const days = cells.filter((c): c is string => !!c && c <= endIn);
    for (let i = 0; i < days.length; i++) {
      const r = rects[days[i]]; if (!r) continue;
      const prev = i ? rects[days[i - 1]] : null;
      const sameRow = prev && Math.abs(prev.y - r.y) < 2;
      out.push({ a: sameRow ? prev : { ...r, x: r.x - r.w * 0.5 }, b: r, d: days[i] });
    }
    return out;
  }, [cells, rects, endIn]);
  const svgRef = useRef<SVGSVGElement>(null);
  const prevEnd = useRef("");
  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const paths = el.querySelectorAll<SVGElement>(".kr-seg");
    const head = el.querySelector<SVGElement>(".kr-mhead");
    const fresh = prevEnd.current !== endIn;
    prevEnd.current = endIn;
    if (reducedMotion() || !fresh) { gsap.set(paths, { opacity: (_i: number, t: Element) => Number((t as SVGElement).dataset.o ?? 1) }); return; }
    const tl = gsap.timeline();
    tl.fromTo(paths, { opacity: 0 }, { opacity: (_i: number, t: Element) => Number((t as SVGElement).dataset.o ?? 1), duration: 0.2, stagger: Math.min(0.03, 0.9 / Math.max(1, paths.length)), ease: "none" }, 0);
    if (head) tl.fromTo(head, { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.5, ease: "back.out(3)" }, ">-0.1");
    return () => { tl.kill(); };
  }, [segs, endIn]);

  /* date zoom */
  const zoomed = useRef("");
  useEffect(() => {
    if (zoomed.current === selected) return;
    const first = zoomed.current === "";
    zoomed.current = selected;
    if (first || reducedMotion()) return;
    const el = gridEl.current?.querySelector<HTMLElement>(`[data-d="${selected}"]`);
    if (!el) return;
    gsap.fromTo(el, { scale: 1.32, zIndex: 5 }, { scale: 1, zIndex: 1, duration: 0.7, ease: "elastic.out(1,.55)", clearProps: "zIndex,transform" });
    gsap.fromTo(el.querySelector(".kr-cell-n"), { scale: 2.2, transformOrigin: "0 0" }, { scale: 1, duration: 0.6, ease: "expo.out", clearProps: "transform" });
  }, [selected]);

  /* drag a piece from the tray onto a date */
  const cellAt = (cx: number, cy: number) => {
    const b = box.current!.getBoundingClientRect();
    const x = cx - b.left, y = cy - b.top;
    return Object.entries(rects).find(([, r]) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)?.[0] ?? null;
  };
  const startDrag = (piece: PieceType, e: React.PointerEvent) => {
    e.preventDefault();
    sfx.paper(true);
    const b = box.current!.getBoundingClientRect();
    setDrag({ piece, x: e.clientX - b.left, y: e.clientY - b.top, over: null });
    const mv = (ev: PointerEvent) => setDrag((d) => d && { ...d, x: ev.clientX - b.left, y: ev.clientY - b.top, over: cellAt(ev.clientX, ev.clientY) });
    const fin = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", fin); window.removeEventListener("pointercancel", fin);
      const d = cellAt(ev.clientX, ev.clientY);
      setDrag(null);
      if (d) { sfx.kClunk(true); onSelect(d); onPlace(d, piece); }
    };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", fin); window.addEventListener("pointercancel", fin);
  };
  const showHover = (d: string | null) => { clearTimeout(hoverT.current); if (d) setHover(d); else hoverT.current = window.setTimeout(() => setHover(null), 160); };

  const sc = hover && rects[hover] ? (() => { const r = rects[hover]; const flip = r.x + r.w / 2 > size.w * 0.55; return { x: r.x + r.w - 20, y: Math.max(0, r.y - 70), flip }; })() : null;
  const dash = trail.style === "dashed" ? `${trail.width * 3} ${trail.width * 2.4}` : trail.style === "dotted" ? `0.1 ${trail.width * 2.6}` : undefined;
  const flowing = trail.flow && (trail.style === "dashed" || trail.style === "dotted");
  const last = segs[segs.length - 1];

  return (
    <section className="kr-grid" aria-label="Month">
      <header className="kr-grid-head">
        <button className="kr-btn ghost" onClick={() => onMonth(-1)} aria-label="Previous month">‹</button>
        <h2>{MONTHS[month]} {year}</h2>
        <button className="kr-btn ghost" onClick={() => onMonth(1)} aria-label="Next month">›</button>
      </header>
      <div className="kr-mg" ref={box}>
        <div className="kr-grid-days" role="grid" ref={gridEl}>
          {HEAD.map((h) => <span key={h} className="kr-gh">{h}</span>)}
          {cells.map((d, i) => d ? (
            <button key={d} data-d={d} role="gridcell" className={`kr-cell ${d === selected ? "on" : ""} ${d === today ? "today" : ""} ${drag?.over === d ? "drop" : ""} ${marks[d] ? "marked" : ""}`}
              onClick={() => { sfx.kTick(i % 2 === 0); onSelect(d); if (matchMedia("(hover: none)").matches) { clearTimeout(hoverT.current); setHover(marks[d] ? d : null); } }}
              onPointerEnter={() => marks[d] && showHover(d)} onPointerLeave={() => marks[d] && showHover(null)} onFocus={() => marks[d] && showHover(d)} onBlur={() => marks[d] && showHover(null)}
              aria-label={`${d}, ${by(d).length} tasks${marks[d] ? `, bookmark: ${marks[d].text}` : ""}`}>
              <span className="kr-cell-n">{Number(d.slice(8))}</span>
              {marks[d] && <span className="kr-cnote">{marks[d].text}</span>}
              <span className="kr-dots">{by(d).slice(0, 4).map((t) => <i key={t.id} className={`k-${t.kind as Kind} ${t.done ? "off" : ""}`} />)}</span>
            </button>
          ) : <span key={`e${i}`} className="kr-cell empty" />)}
        </div>
        <svg ref={svgRef} className="kr-mtrail" width={size.w} height={size.h} aria-hidden="true">
          {segs.map((s, i) => {
            const t = (i + 1) / segs.length;
            const comet = trail.style === "comet";
            const y1 = s.a.y + s.a.h - 8, y2 = s.b.y + s.b.h - 8;
            const o = comet ? Math.pow(t, 1.5) : 0.95;
            const w = comet ? trail.width * (0.35 + 0.65 * t) : trail.width;
            const x1 = s.a.x + s.a.w / 2, x2 = s.b.x + s.b.w / 2;
            return (
              <g key={s.d}>
                {trail.style === "glow" && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={trail.color} strokeWidth={trail.width * 3} opacity={0.22} strokeLinecap="round" className="kr-seg" data-o="0.22" />}
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={trail.color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} className={`kr-seg ${flowing ? "kr-flow" : ""}`} data-o={o} opacity={o} />
              </g>
            );
          })}
          {last && <circle className="kr-mhead" cx={last.b.x + last.b.w / 2} cy={last.b.y + last.b.h - 8} r={trail.width * 1.6 + 2} fill={trail.color} />}
        </svg>
        {chess && (
          <>
            <Chess3D scene={scene} paused={paused} />
            {sc && hover && marks[hover] && <Scroll key={hover} x={sc.x} y={sc.y} flip={sc.flip} mark={marks[hover]} date={hover} />}
            <div className="kr-tray" aria-label="Bookmark pieces">
              {PIECES.map((p) => (
                <button key={p.id} className="kr-slot3d" onPointerDown={(e) => startDrag(p.id, e)} onClick={(e) => { if (e.detail === 0) onPlace(selected, p.id); }}
                  title={`${p.label}: ${p.meaning}. Drag onto a date.`} aria-label={`${p.label}, ${p.meaning}. Drag onto a date, or press Enter to place on the selected date.`}>
                  <span>{p.meaning}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {chess && <p className="kr-fine kr-trayhint">Drag a piece onto a date to leave a bookmark. Hover a piece to open its note.</p>}
    </section>
  );
}
