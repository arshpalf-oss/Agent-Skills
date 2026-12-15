import { useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { uid, type Board, type Stroke } from "./notesStore";

const COLORS = ["#fafafa", "#f97316", "#60a5fa", "#4ade80", "#f472b6", "#facc15"];
const NOTE_COLORS = ["#fb923c", "#fde047", "#86efac", "#93c5fd", "#f9a8d4"];
type Tool = Stroke["kind"] | "erase";

/** Whiteboard: SVG strokes (pen, line, box, ellipse, eraser) plus draggable sticky notes. */
export function Whiteboard({ board, onBoard }: { board: Board; onBoard: (b: Board) => void }) {
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [w, setW] = useState(3);
  const [live, setLive] = useState<Stroke | null>(null);
  const surf = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);

  const pt = (e: { clientX: number; clientY: number }): [number, number] => { const r = surf.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest(".wb-stk")) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = pt(e);
    if (tool === "erase") { erase(p); return; }
    setLive({ id: uid(), kind: tool, color, w, pts: [p, p] });
  };
  const hit = (s: Stroke, [x, y]: [number, number]) => {
    const r = 10 + s.w;
    if (s.kind === "pen") return s.pts.some(([a, b]) => Math.hypot(a - x, b - y) < r);
    const [[x1, y1], [x2, y2]] = [s.pts[0], s.pts[s.pts.length - 1]];
    if (s.kind === "line") { const l = Math.hypot(x2 - x1, y2 - y1) || 1; const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / (l * l))); return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1))) < r; }
    const lx = Math.min(x1, x2), hx = Math.max(x1, x2), ly = Math.min(y1, y2), hy = Math.max(y1, y2);
    return x > lx - r && x < hx + r && y > ly - r && y < hy + r;
  };
  const erase = (p: [number, number]) => { const keep = board.strokes.filter((s) => !hit(s, p)); if (keep.length !== board.strokes.length) { sfx.kTick(false); onBoard({ ...board, strokes: keep }); } };
  const move = (e: React.PointerEvent) => {
    if (drag.current) return;
    const p = pt(e);
    if (tool === "erase") { if (e.buttons) erase(p); return; }
    if (!live) return;
    setLive({ ...live, pts: live.kind === "pen" ? [...live.pts, p] : [live.pts[0], p] });
  };
  const up = () => {
    if (!live) return;
    if (live.pts.length > 2 || Math.hypot(live.pts[1][0] - live.pts[0][0], live.pts[1][1] - live.pts[0][1]) > 3) { sfx.kTick(true); onBoard({ ...board, strokes: [...board.strokes, live] }); }
    setLive(null);
  };
  const d = (s: Stroke) => {
    if (s.kind === "pen") return s.pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
    return "";
  };
  const shape = (s: Stroke, k: string) => {
    const [[x1, y1], [x2, y2]] = [s.pts[0], s.pts[s.pts.length - 1]];
    const p = { key: k, stroke: s.color, strokeWidth: s.w, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    if (s.kind === "pen") return <path {...p} d={d(s)} />;
    if (s.kind === "line") return <line {...p} x1={x1} y1={y1} x2={x2} y2={y2} />;
    if (s.kind === "rect") return <rect {...p} x={Math.min(x1, x2)} y={Math.min(y1, y2)} width={Math.abs(x2 - x1)} height={Math.abs(y2 - y1)} rx={4} />;
    return <ellipse {...p} cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} rx={Math.abs(x2 - x1) / 2} ry={Math.abs(y2 - y1) / 2} />;
  };
  const addSticky = (x = 80 + board.stickies.length * 24, y = 70 + board.stickies.length * 24) => { sfx.paper(true); onBoard({ ...board, stickies: [...board.stickies, { id: uid(), x, y, text: "", color: NOTE_COLORS[board.stickies.length % NOTE_COLORS.length] }] }); };
  const upd = (id: string, p: object) => onBoard({ ...board, stickies: board.stickies.map((s) => (s.id === id ? { ...s, ...p } : s)) });
  const undo = () => { sfx.kTick(false); onBoard({ ...board, strokes: board.strokes.slice(0, -1) }); };

  const tools: [Tool, string][] = [["pen", "Pen"], ["line", "Line"], ["rect", "Box"], ["ellipse", "Circle"], ["erase", "Eraser"]];
  return (
    <div>
      <div className="wb-bar">
        {tools.map(([id, t]) => <button key={id} className={`kr-btn ${tool === id ? "on" : ""}`} aria-pressed={tool === id} onClick={() => { sfx.kTick(true); setTool(id); }}>{t}</button>)}
        <span style={{ width: 8 }} />
        {COLORS.map((c) => <button key={c} className={`wb-sw ${color === c ? "on" : ""}`} style={{ background: c }} aria-label={`Colour ${c}`} onClick={() => { setColor(c); if (tool === "erase") setTool("pen"); }} />)}
        <input type="range" min={1} max={12} value={w} onChange={(e) => setW(+e.target.value)} aria-label="Stroke width" style={{ width: 90 }} />
        <span style={{ flex: 1 }} />
        <button className="kr-btn" onClick={() => addSticky()}>+ Sticky</button>
        <button className="kr-btn" disabled={!board.strokes.length} onClick={undo}>Undo</button>
        <button className="kr-btn ghost" disabled={!board.strokes.length && !board.stickies.length} onClick={() => { sfx.paper(false); onBoard({ strokes: [], stickies: [] }); }}>Clear</button>
      </div>
      <div className="wb-surf" ref={surf} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={(e) => { if (!(e.target as HTMLElement).closest(".wb-stk") && tool !== "erase") { const [x, y] = pt(e); addSticky(x - 75, y - 20); } }} style={{ cursor: tool === "erase" ? "cell" : "crosshair" }}>
        <svg aria-label="Whiteboard drawing">{board.strokes.map((s) => shape(s, s.id))}{live && shape(live, "live")}</svg>
        {board.stickies.map((s) => (
          <div key={s.id} className="wb-stk" style={{ left: s.x, top: s.y, background: s.color }}>
            <b onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); const p = pt(e); drag.current = { id: s.id, dx: p[0] - s.x, dy: p[1] - s.y }; }}
              onPointerMove={(e) => { const g = drag.current; if (!g || g.id !== s.id) return; const p = pt(e); upd(s.id, { x: p[0] - g.dx, y: p[1] - g.dy }); }}
              onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} aria-label="Drag sticky note" />
            <button aria-label="Delete sticky note" onClick={() => { sfx.kTick(false); onBoard({ ...board, stickies: board.stickies.filter((x) => x.id !== s.id) }); }}>×</button>
            <textarea value={s.text} onChange={(e) => upd(s.id, { text: e.target.value })} placeholder="Type…" aria-label="Sticky note text" />
          </div>
        ))}
      </div>
      <p className="kr-fine" style={{ marginTop: 10 }}>Draw with a mouse, finger or pen. Eraser removes whole strokes. Double-click empty space for a sticky note. Saved on this device.</p>
    </div>
  );
}
