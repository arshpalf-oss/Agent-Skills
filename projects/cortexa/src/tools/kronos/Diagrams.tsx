import { useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { uid, type DNode, type Diagram } from "./notesStore";

const SIZE: Record<DNode["shape"], [number, number]> = { box: [130, 52], pill: [130, 48], diamond: [150, 76] };

/** Diagram editor: boxes, pills and decision diamonds joined by arrows; flowchart, tree or mind-map by hand. */
export function Diagrams({ diagram, onDiagram }: { diagram: Diagram; onDiagram: (d: Diagram) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [link, setLink] = useState(false);
  const [from, setFrom] = useState<string | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const surf = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const byId = (id: string) => diagram.nodes.find((n) => n.id === id);
  const ctr = (n: DNode): [number, number] => [n.x + SIZE[n.shape][0] / 2, n.y + SIZE[n.shape][1] / 2];
  const pt = (e: { clientX: number; clientY: number }) => { const r = surf.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };

  const add = (shape: DNode["shape"]) => {
    sfx.paper(true);
    const n = diagram.nodes.length;
    const node: DNode = { id: uid(), x: 40 + (n % 5) * 40, y: 200 + (n % 4) * 30, label: shape === "diamond" ? "Question?" : "New step", shape };
    onDiagram({ ...diagram, nodes: [...diagram.nodes, node] }); setSel(node.id); setEdit(node.id);
  };
  const del = () => { if (!sel) return; sfx.kTick(false); onDiagram({ nodes: diagram.nodes.filter((n) => n.id !== sel), edges: diagram.edges.filter((e) => e.a !== sel && e.b !== sel) }); setSel(null); };
  const click = (id: string) => {
    if (link) {
      if (!from) { sfx.kTick(true); setFrom(id); return; }
      if (from !== id) {
        sfx.kClunk(true);
        const ex = diagram.edges.find((e) => e.a === from && e.b === id);
        onDiagram({ ...diagram, edges: ex ? diagram.edges.filter((e) => e !== ex) : [...diagram.edges, { id: uid(), a: from, b: id }] });
      }
      setFrom(null); return;
    }
    setSel(id);
  };
  const edgePath = (a: DNode, b: DNode) => {
    const [x1, y1] = ctr(a), [x2, y2] = ctr(b);
    const dx = x2 - x1, dy = y2 - y1;
    const k = (n: DNode, sx: number, sy: number) => { const [w, h] = SIZE[n.shape]; const t = Math.min(sx ? w / 2 / Math.abs(sx) : 1e9, sy ? h / 2 / Math.abs(sy) : 1e9); return t; };
    const t1 = k(a, dx, dy), t2 = k(b, dx, dy);
    return `M${x1 + dx * t1} ${y1 + dy * t1}L${x2 - dx * t2 - Math.sign(dx) * 0} ${y2 - dy * t2}`;
  };
  const shapeEl = (n: DNode) => {
    const [w, h] = SIZE[n.shape];
    if (n.shape === "diamond") return <polygon className="sh" points={`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`} />;
    return <rect className="sh" width={w} height={h} rx={n.shape === "pill" ? h / 2 : 8} />;
  };
  const exportSvg = () => {
    const xs = diagram.nodes.flatMap((n) => [n.x, n.x + SIZE[n.shape][0]]), ys = diagram.nodes.flatMap((n) => [n.y, n.y + SIZE[n.shape][1]]);
    const x0 = Math.min(...xs) - 20, y0 = Math.min(...ys) - 20, W = Math.max(...xs) - x0 + 20, H = Math.max(...ys) - y0 + 20;
    const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);
    const body = diagram.edges.map((e) => { const a = byId(e.a), b = byId(e.b); return a && b ? `<path d="${edgePath(a, b)}" stroke="#71717a" stroke-width="2" fill="none" marker-end="url(#m)"/>` : ""; }).join("")
      + diagram.nodes.map((n) => { const [w, h] = SIZE[n.shape]; const sh = n.shape === "diamond" ? `<polygon points="${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}"` : `<rect width="${w}" height="${h}" rx="${n.shape === "pill" ? h / 2 : 8}"`; return `<g transform="translate(${n.x} ${n.y})">${sh} fill="#18181b" stroke="#52525b" stroke-width="1.5"/><text x="${w / 2}" y="${h / 2}" fill="#fafafa" font-family="sans-serif" font-size="13" text-anchor="middle" dominant-baseline="central">${esc(n.label)}</text></g>`; }).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${W} ${H}" width="${W}" height="${H}"><rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="#09090b"/><defs><marker id="m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#71717a"/></marker></defs>${body}</svg>`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); a.download = "kronos-diagram.svg"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const en = edit ? byId(edit) : null;

  return (
    <div>
      <div className="wb-bar">
        <button className="kr-btn" onClick={() => add("box")}>+ Box</button>
        <button className="kr-btn" onClick={() => add("pill")}>+ Start / end</button>
        <button className="kr-btn" onClick={() => add("diamond")}>+ Decision</button>
        <button className={`kr-btn ${link ? "on" : ""}`} aria-pressed={link} onClick={() => { sfx.kTick(true); setLink((v) => !v); setFrom(null); }}>{link ? (from ? "Pick target" : "Pick source") : "Connect"}</button>
        <button className="kr-btn" disabled={!sel} onClick={() => setEdit(sel)}>Rename</button>
        <button className="kr-btn" disabled={!sel} onClick={del}>Delete</button>
        <span style={{ flex: 1 }} />
        <button className="kr-btn" disabled={!diagram.nodes.length} onClick={exportSvg}>Download SVG</button>
        <button className="kr-btn ghost" onClick={() => { sfx.paper(false); onDiagram({ nodes: [], edges: [] }); setSel(null); }}>Clear</button>
      </div>
      <div className="wb-surf" ref={surf} onPointerDown={(e) => { if (e.target === e.currentTarget || (e.target as Element).tagName === "svg") { setSel(null); setEdit(null); } }}>
        <svg>
          <defs><marker id="dg-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#71717a" /></marker></defs>
          {diagram.edges.map((e) => { const a = byId(e.a), b = byId(e.b); return a && b ? <path key={e.id} d={edgePath(a, b)} stroke="#71717a" strokeWidth={2} fill="none" markerEnd="url(#dg-arr)" /> : null; })}
          {diagram.nodes.map((n) => (
            <g key={n.id} className={`dg-node ${sel === n.id ? "sel" : ""} ${from === n.id ? "from" : ""}`} transform={`translate(${n.x} ${n.y})`}
              onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId); const p = pt(e); drag.current = { id: n.id, dx: p[0] - n.x, dy: p[1] - n.y, moved: false }; }}
              onPointerMove={(e) => { const g = drag.current; if (!g || g.id !== n.id || link) return; const p = pt(e); g.moved = true; onDiagram({ ...diagram, nodes: diagram.nodes.map((m) => (m.id === n.id ? { ...m, x: Math.round(p[0] - g.dx), y: Math.round(p[1] - g.dy) } : m)) }); }}
              onPointerUp={() => { const g = drag.current; drag.current = null; if (g && !g.moved) click(n.id); }}
              onDoubleClick={() => { setSel(n.id); setEdit(n.id); }}>
              {shapeEl(n)}
              <text x={SIZE[n.shape][0] / 2} y={SIZE[n.shape][1] / 2}>{n.label}</text>
            </g>
          ))}
        </svg>
        {en && <input className="dg-edit" autoFocus defaultValue={en.label} style={{ left: ctr(en)[0], top: ctr(en)[1] }} aria-label="Node label"
          onBlur={(e) => { const v = e.target.value.trim() || en.label; onDiagram({ ...diagram, nodes: diagram.nodes.map((m) => (m.id === en.id ? { ...m, label: v } : m)) }); setEdit(null); }}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { e.stopPropagation(); setEdit(null); } }} />}
      </div>
      <p className="kr-fine" style={{ marginTop: 10 }}>Drag shapes to move them. Double-click to rename. Connect: pick a source then a target; pick the same pair again to remove the arrow. Download SVG to use it elsewhere.</p>
    </div>
  );
}
