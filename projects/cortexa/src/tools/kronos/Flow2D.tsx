import { useEffect, useMemo, useRef, useState } from "react";
import { TYPE_META, type FNode, type Graph } from "./flowGraph";

type Props = { graph: Graph; selected: string | null; linkFrom: string | null; onNode: (id: string) => void };
const W = 190, H = 58;

/** A flat board of nodes laid on a tilted plane. Drag the background to pan, scroll to zoom, drag a card to move it. */
export function Flow2D({ graph, selected, linkFrom, onNode }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 0.8, tilt: 38 });
  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>({});
  const [hover, setHover] = useState<string | null>(null);
  const viewRef = useRef(view); viewRef.current = view;
  const P = (n: FNode) => pos[n.id] ?? { x: n.x, y: n.y };
  const bounds = useMemo(() => {
    const xs = graph.nodes.map((n) => n.x), ys = graph.nodes.map((n) => n.y);
    return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs) + W };
  }, [graph.nodes]);
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes]);
  const near = useMemo(() => {
    const f = hover ?? selected; const s = new Set<string>();
    if (f) { s.add(f); graph.edges.forEach((e) => { if (e.a === f) s.add(e.b); if (e.b === f) s.add(e.a); }); }
    return s;
  }, [graph.edges, hover, selected]);

  // open centred on today at a readable size
  const todayX = useMemo(() => (graph.nodes.find((n) => n.sub === "Today" && n.type === "date")?.x ?? bounds.cx) - bounds.cx, [graph.nodes, bounds.cx]);
  useEffect(() => { setView((v) => ({ ...v, x: -todayX * 0.8, y: 60, k: 0.8 })); }, [todayX]);
  // wheel zoom needs a non-passive listener
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const f = (e: WheelEvent) => { e.preventDefault(); setView((v) => ({ ...v, k: Math.min(2, Math.max(0.25, v.k * Math.exp(-e.deltaY * 0.0012))) })); };
    el.addEventListener("wheel", f, { passive: false });
    return () => el.removeEventListener("wheel", f);
  }, []);

  const pan = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest(".kr-fn")) return;
    const sx = e.clientX, sy = e.clientY, ox = view.x, oy = view.y;
    const mv = (ev: PointerEvent) => setView((v) => ({ ...v, x: ox + ev.clientX - sx, y: oy + ev.clientY - sy }));
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };
  const dragNode = (n: FNode, e: React.PointerEvent) => {
    e.stopPropagation();
    const sx = e.clientX, sy = e.clientY, o = P(n); let moved = false;
    const mv = (ev: PointerEvent) => {
      const v = viewRef.current;
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      setPos((p) => ({ ...p, [n.id]: { x: o.x + dx / v.k, y: o.y + dy / (v.k * Math.max(0.3, Math.cos((v.tilt * Math.PI) / 180))) } }));
    };
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); if (!moved) onNode(n.id); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };

  const path = (a: FNode, b: FNode) => {
    const pa = P(a), pb = P(b), ax = pa.x - bounds.cx, ay = pa.y - bounds.cy, bx = pb.x - bounds.cx, by = pb.y - bounds.cy;
    if (Math.abs(bx - ax) > Math.abs(by - ay)) { const m = (bx - ax) / 2; return `M${ax + W / 2} ${ay} C${ax + W / 2 + m} ${ay} ${bx - W / 2 - m} ${by} ${bx - W / 2} ${by}`; }
    const m = (by - ay) / 2; const s = by > ay ? 1 : -1;
    return `M${ax} ${ay + (s * H) / 2} C${ax} ${ay + m} ${bx} ${by - m} ${bx} ${by - (s * H) / 2}`;
  };

  return (
    <div className="kr-fl2" ref={stage} onPointerDown={pan}>
      <div className="kr-fl2-plane" style={{ transform: `translate(${view.x}px, ${view.y}px) rotateX(${view.tilt}deg) scale(${view.k})` }}>
        <div className="kr-fl2-floor" style={{ width: bounds.w + 900, height: 2200 }} />
        <svg className="kr-fl2-edges" width="1" height="1" style={{ overflow: "visible" }} aria-hidden="true">
          {graph.edges.map((e) => {
            const a = byId.get(e.a), b = byId.get(e.b); if (!a || !b) return null;
            const on = near.has(e.a) && near.has(e.b) && (hover ?? selected) !== null;
            return <path key={e.id} d={path(a, b)} className={`kr-fe ${e.spine ? "spine" : ""} ${e.custom ? "custom" : ""} ${on ? "on" : ""}`} fill="none" />;
          })}
        </svg>
        {graph.nodes.map((n) => {
          const p = P(n), m = TYPE_META[n.type];
          const dim = (hover ?? selected) && !near.has(n.id);
          return (
            <button key={n.id} className={`kr-fn n-${n.type} ${selected === n.id ? "sel" : ""} ${linkFrom === n.id ? "from" : ""} ${dim ? "dim" : ""}`}
              style={{ left: p.x - bounds.cx - W / 2, top: p.y - bounds.cy - H / 2, width: W, height: H, ["--c" as string]: m.color, ["--z" as string]: `${Math.round(Math.max(m.z, 0) * 28) + 6}px` }}
              onPointerDown={(e) => dragNode(n, e)} onPointerEnter={() => setHover(n.id)} onPointerLeave={() => setHover(null)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onNode(n.id); } }}>
              <i className="kr-fn-bar" />
              <span className="kr-fn-t"><small>{m.label.replace(/s$/, "")}{n.sub ? ` · ${n.sub}` : ""}</small><b>{n.label}</b></span>
            </button>
          );
        })}
      </div>
      <div className="kr-fl2-ctl">
        <label>Tilt<input type="range" min={0} max={70} value={view.tilt} onChange={(e) => setView((v) => ({ ...v, tilt: Number(e.target.value) }))} aria-label="Tilt" /></label>
        <button className="kr-btn ghost" onClick={() => { setPos({}); setView((v) => ({ ...v, x: -todayX * 0.8, y: 60, k: 0.8, tilt: 38 })); }}>Reset</button>
      </div>
    </div>
  );
}
