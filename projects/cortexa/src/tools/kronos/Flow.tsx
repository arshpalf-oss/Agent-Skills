import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { TYPE_META, buildGraph, useCustomEdges, type NType } from "./flowGraph";
import { Flow2D } from "./Flow2D";
import type { Mark } from "./marks";
import type { Task } from "./data";
import type { VItem } from "./vaultStore";

const Flow3D = lazy(() => import("./Flow3D").then((m) => ({ default: m.Flow3D })));
type Props = { today: string; tasks: Task[]; vault: Record<string, VItem[]>; marks: Record<string, Mark>; paused: boolean; onOpenTask: (id: string) => void; onDay: (date: string) => void };
const TYPES = Object.keys(TYPE_META) as NType[];

/** Flow: tasks, dates, events, notes, links and bookmarks as one connected graph, in a tilted 2D plane or a full 3D room. */
export function Flow({ today, tasks, vault, marks, paused, onOpenTask, onDay }: Props) {
  const [mode, setMode] = useState<"2d" | "3d">("2d");
  const wrap = useRef<HTMLDivElement>(null);
  const [fs, setFs] = useState(false);
  // real Fullscreen API where it exists (desktop, Android); iOS Safari has none for divs, so .fs also works as a fixed overlay
  const toggleFs = () => {
    sfx.kClunk(true);
    const el = wrap.current; if (!el) return;
    if (fs) { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); setFs(false); return; }
    setFs(true);
    if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
  };
  useEffect(() => {
    const on = () => { if (!document.fullscreenElement) setFs(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && fs) { e.stopPropagation(); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); setFs(false); } };
    document.addEventListener("fullscreenchange", on);
    window.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("fullscreenchange", on); window.removeEventListener("keydown", key, true); };
  }, [fs]);
  const [hidden, setHidden] = useState<Set<NType>>(new Set());
  const [sel, setSel] = useState<string | null>(null);
  const [link, setLink] = useState(false);
  const [from, setFrom] = useState<string | null>(null);
  const { custom, toggle } = useCustomEdges();
  const full = useMemo(() => buildGraph(today, tasks, vault, marks, custom), [today, tasks, vault, marks, custom]);
  const graph = useMemo(() => {
    const nodes = full.nodes.filter((n) => !hidden.has(n.type));
    const ok = new Set(nodes.map((n) => n.id));
    return { nodes, edges: full.edges.filter((e) => ok.has(e.a) && ok.has(e.b)) };
  }, [full, hidden]);
  const node = sel ? full.nodes.find((n) => n.id === sel) : null;
  const degree = node ? full.edges.filter((e) => e.a === node.id || e.b === node.id).length : 0;

  const onNode = (id: string) => {
    if (link) {
      if (!from) { sfx.kTick(true); setFrom(id); return; }
      if (from !== id) { sfx.kClunk(true); toggle(from, id); }
      setFrom(null); return;
    }
    sfx.paper(true); setSel((s) => (s === id ? null : id));
  };
  const count = (t: NType) => full.nodes.filter((n) => n.type === t).length;
  const flip = (t: NType) => { sfx.kTick(false); setHidden((h) => { const n = new Set(h); if (n.has(t)) n.delete(t); else n.add(t); return n; }); };

  return (
    <div ref={wrap} className={`kr-flow-wrap ${fs ? "fs" : ""}`}>
      <header className="kr-flow-head">
        <div><p className="kr-eyebrow">Flow</p><h2>How it all connects</h2></div>
        <div className="kr-flow-ctl">
          <div className="kr-seg" role="radiogroup" aria-label="Flow format">
            {([["2d", "2D plane"], ["3d", "3D space"]] as const).map(([id, t]) => (
              <button key={id} role="radio" aria-checked={mode === id} className={mode === id ? "on" : ""} onClick={() => { sfx.kClunk(true); setMode(id); }}>{t}</button>
            ))}
          </div>
          <button className={`kr-btn ${link ? "brass" : ""}`} aria-pressed={link} onClick={() => { sfx.kTick(true); setLink((v) => !v); setFrom(null); }}>{link ? (from ? "Pick the second item" : "Pick the first item") : "Connect items"}</button>
          <button className="kr-btn" aria-pressed={fs} onClick={toggleFs} aria-label={fs ? "Exit full screen" : "Full screen"}>{fs ? "Exit full screen" : "Full screen"}</button>
        </div>
      </header>
      <div className="kr-flow-chips" role="group" aria-label="Show">
        {TYPES.map((t) => (
          <button key={t} className={hidden.has(t) ? "off" : ""} aria-pressed={!hidden.has(t)} onClick={() => flip(t)}><i style={{ background: TYPE_META[t].color }} />{TYPE_META[t].label} <small>{count(t)}</small></button>
        ))}
      </div>
      <div className={`kr-flow-board ${link ? "linking" : ""}`}>
        {mode === "2d" ? <Flow2D graph={graph} selected={sel} linkFrom={from} onNode={onNode} />
          : <Suspense fallback={<p className="kr-fl3-fallback show">Loading 3D…</p>}><Flow3D graph={graph} selected={sel} linkFrom={from} paused={paused} onNode={onNode} /></Suspense>}
        {node && (
          <aside className="kr-flow-card" style={{ ["--c" as string]: TYPE_META[node.type].color }}>
            <p className="kr-eyebrow">{TYPE_META[node.type].label.replace(/s$/, "")}{node.sub ? ` · ${node.sub}` : ""}</p>
            <h3>{node.label}</h3>
            <p className="kr-fine">{degree} connection{degree === 1 ? "" : "s"}{node.date ? ` · ${node.date}` : ""}</p>
            <div className="kr-flow-acts">
              {node.taskId && <button className="kr-btn brass" onClick={() => onOpenTask(node.taskId!)}>Open workbook</button>}
              {node.date && <button className="kr-btn" onClick={() => onDay(node.date!)}>Open day</button>}
              <button className="kr-btn ghost" onClick={() => setSel(null)}>Close</button>
            </div>
          </aside>
        )}
      </div>
      <p className="kr-fine">{mode === "2d" ? "Drag the board to pan, scroll to zoom, drag a card to move it, use the slider to tilt the plane." : "Drag to orbit, scroll to move closer, click a card to fly to it."} Dashed amber lines are connections you drew with Connect items: pick two items; pick the same pair again to remove it.</p>
    </div>
  );
}
