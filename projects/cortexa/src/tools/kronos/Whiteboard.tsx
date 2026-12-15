import { useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { pickImage } from "./imgUtil";
import { uid, type Board, type Stroke } from "./notesStore";

const COLORS = ["#fafafa", "#f97316", "#60a5fa", "#4ade80", "#f472b6", "#facc15"];
const NOTE_COLORS = ["#fb923c", "#fde047", "#86efac", "#93c5fd", "#f9a8d4"];
type Tool = Stroke["kind"] | "erase";
type Drag = { kind: "stk" | "img" | "rs"; id: string; dx: number; dy: number; w0?: number; x0?: number };

type Props = { boards: Board[]; boardId: string; onBoards: (b: Board[]) => void; onBoardId: (id: string) => void };

/** Whiteboards: several boards, SVG strokes, sticky notes and pictures. Autosaved by the parent store. */
export function Whiteboard({ boards, boardId, onBoards, onBoardId }: Props) {
  const board = boards.find((b) => b.id === boardId) ?? boards[0];
  const setBoard = (fn: (b: Board) => Board) => onBoards(boards.map((b) => (b.id === board.id ? fn(b) : b)));
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [w, setW] = useState(3);
  const [live, setLive] = useState<Stroke | null>(null);
  const [ren, setRen] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const surf = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const pt = (e: { clientX: number; clientY: number }): [number, number] => { const r = surf.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const lockSel = (on: boolean) => document.body.classList.toggle("kr-noselect", on); // no text selection while drawing or dragging

  const down = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest(".wb-item")) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    lockSel(true);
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
  const erase = (p: [number, number]) => { const keep = board.strokes.filter((s) => !hit(s, p)); if (keep.length !== board.strokes.length) { sfx.kTick(false); setBoard((b) => ({ ...b, strokes: keep })); } };
  const move = (e: React.PointerEvent) => {
    const g = drag.current;
    if (g) {
      const p = pt(e);
      if (g.kind === "stk") setBoard((b) => ({ ...b, stickies: b.stickies.map((s) => (s.id === g.id ? { ...s, x: p[0] - g.dx, y: p[1] - g.dy } : s)) }));
      else if (g.kind === "img") setBoard((b) => ({ ...b, images: b.images.map((s) => (s.id === g.id ? { ...s, x: p[0] - g.dx, y: p[1] - g.dy } : s)) }));
      else setBoard((b) => ({ ...b, images: b.images.map((s) => (s.id === g.id ? { ...s, w: Math.max(60, (g.w0 ?? 100) + (p[0] - g.dx)) } : s)) }));
      return;
    }
    const p = pt(e);
    if (tool === "erase") { if (e.buttons) erase(p); return; }
    if (!live) return;
    setLive({ ...live, pts: live.kind === "pen" ? [...live.pts, p] : [live.pts[0], p] });
  };
  const up = () => {
    drag.current = null; lockSel(false);
    if (!live) return;
    if (live.pts.length > 2 || Math.hypot(live.pts[1][0] - live.pts[0][0], live.pts[1][1] - live.pts[0][1]) > 3) { sfx.kTick(true); setBoard((b) => ({ ...b, strokes: [...b.strokes, live] })); }
    setLive(null);
  };
  const startDrag = (e: React.PointerEvent, g: Omit<Drag, "dx" | "dy">, x: number, y: number) => {
    e.stopPropagation(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); lockSel(true);
    const p = pt(e); drag.current = { ...g, dx: g.kind === "rs" ? p[0] : p[0] - x, dy: p[1] - y };
  };
  const shape = (s: Stroke, k: string) => {
    const [[x1, y1], [x2, y2]] = [s.pts[0], s.pts[s.pts.length - 1]];
    const p = { key: k, stroke: s.color, strokeWidth: s.w, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    if (s.kind === "pen") return <path {...p} d={s.pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("")} />;
    if (s.kind === "line") return <line {...p} x1={x1} y1={y1} x2={x2} y2={y2} />;
    if (s.kind === "rect") return <rect {...p} x={Math.min(x1, x2)} y={Math.min(y1, y2)} width={Math.abs(x2 - x1)} height={Math.abs(y2 - y1)} rx={4} />;
    return <ellipse {...p} cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} rx={Math.abs(x2 - x1) / 2} ry={Math.abs(y2 - y1) / 2} />;
  };
  const addSticky = (x = 80 + board.stickies.length * 24, y = 70 + board.stickies.length * 24) => { sfx.paper(true); setBoard((b) => ({ ...b, stickies: [...b.stickies, { id: uid(), x, y, text: "", color: NOTE_COLORS[b.stickies.length % NOTE_COLORS.length] }] })); };
  const addImage = async () => { const src = await pickImage(900); if (!src) return; sfx.paper(true); setBoard((b) => ({ ...b, images: [...b.images, { id: uid(), x: 120 + b.images.length * 24, y: 90 + b.images.length * 24, w: 240, src }] })); };
  const updStk = (id: string, p: object) => setBoard((b) => ({ ...b, stickies: b.stickies.map((s) => (s.id === id ? { ...s, ...p } : s)) }));
  const newBoard = () => { sfx.paper(true); const id = uid(); onBoards([...boards, { id, name: `Board ${boards.length + 1}`, strokes: [], stickies: [], images: [] }]); onBoardId(id); };
  const delBoard = () => {
    if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return; }
    sfx.paper(false); const rest = boards.filter((b) => b.id !== board.id); onBoards(rest); onBoardId(rest[0].id); setArmed(false);
  };
  const rename = (id: string, name: string) => { onBoards(boards.map((b) => (b.id === id ? { ...b, name: name.trim() || b.name } : b))); setRen(null); };

  const tools: [Tool, string][] = [["pen", "Pen"], ["line", "Line"], ["rect", "Box"], ["ellipse", "Circle"], ["erase", "Eraser"]];
  const empty = !board.strokes.length && !board.stickies.length && !board.images.length;
  return (
    <div className="nt-pane">
      <div className="wb-tabs" role="tablist" aria-label="Boards">
        {boards.map((b) => (
          <button key={b.id} role="tab" aria-selected={b.id === board.id} className={b.id === board.id ? "on" : ""} onClick={() => { if (b.id !== board.id) { sfx.kTick(true); onBoardId(b.id); } }} onDoubleClick={() => setRen(b.id)}>
            {ren === b.id ? <input autoFocus defaultValue={b.name} aria-label="Board name" onClick={(e) => e.stopPropagation()} onBlur={(e) => rename(b.id, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { e.stopPropagation(); setRen(null); } }} /> : b.name}
          </button>
        ))}
        <button className="wb-add" onClick={newBoard}>+ New board</button>
        {boards.length > 1 && <button className={`wb-del ${armed ? "armed" : ""}`} onClick={delBoard}>{armed ? "Click again to delete" : "Delete board"}</button>}
      </div>
      <div className="wb-bar">
        {tools.map(([id, t]) => <button key={id} className={`kr-btn ${tool === id ? "on" : ""}`} aria-pressed={tool === id} onClick={() => { sfx.kTick(true); setTool(id); }}>{t}</button>)}
        <span style={{ width: 8 }} />
        {COLORS.map((c) => <button key={c} className={`wb-sw ${color === c ? "on" : ""}`} style={{ background: c }} aria-label={`Colour ${c}`} onClick={() => { setColor(c); if (tool === "erase") setTool("pen"); }} />)}
        <input type="range" min={1} max={12} value={w} onChange={(e) => setW(+e.target.value)} aria-label="Stroke width" style={{ width: 90 }} />
        <span style={{ flex: 1 }} />
        <button className="kr-btn" onClick={() => addSticky()}>+ Sticky</button>
        <button className="kr-btn" onClick={() => void addImage()}>+ Image</button>
        <button className="kr-btn" disabled={!board.strokes.length} onClick={() => { sfx.kTick(false); setBoard((b) => ({ ...b, strokes: b.strokes.slice(0, -1) })); }}>Undo</button>
        <button className="kr-btn ghost" disabled={empty} onClick={() => { sfx.paper(false); setBoard((b) => ({ ...b, strokes: [], stickies: [], images: [] })); }}>Clear</button>
      </div>
      <div className="wb-surf" ref={surf} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onMouseDown={(e) => { if (!(e.target as HTMLElement).closest("textarea,input")) e.preventDefault(); }}
        onDoubleClick={(e) => { if (!(e.target as HTMLElement).closest(".wb-item") && tool !== "erase") { const [x, y] = pt(e); addSticky(x - 75, y - 20); } }} style={{ cursor: tool === "erase" ? "cell" : "crosshair" }}>
        {board.images.map((m) => (
          <div key={m.id} className="wb-item wb-img" style={{ left: m.x, top: m.y, width: m.w }}>
            <img src={m.src} alt="" draggable={false} />
            <b onPointerDown={(e) => startDrag(e, { kind: "img", id: m.id }, m.x, m.y)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Drag image" />
            <button aria-label="Remove image" onClick={() => { sfx.kTick(false); setBoard((b) => ({ ...b, images: b.images.filter((x) => x.id !== m.id) })); }}>×</button>
            <i className="wb-rs" onPointerDown={(e) => startDrag(e, { kind: "rs", id: m.id, w0: m.w }, 0, 0)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Resize image" />
          </div>
        ))}
        <svg aria-label="Whiteboard drawing">{board.strokes.map((s) => shape(s, s.id))}{live && shape(live, "live")}</svg>
        {board.stickies.map((s) => (
          <div key={s.id} className="wb-item wb-stk" style={{ left: s.x, top: s.y, background: s.color }}>
            <b onPointerDown={(e) => startDrag(e, { kind: "stk", id: s.id }, s.x, s.y)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Drag sticky note" />
            <button aria-label="Delete sticky note" onClick={() => { sfx.kTick(false); setBoard((b) => ({ ...b, stickies: b.stickies.filter((x) => x.id !== s.id) })); }}>×</button>
            <textarea value={s.text} onChange={(e) => updStk(s.id, { text: e.target.value })} placeholder="Type…" aria-label="Sticky note text" />
          </div>
        ))}
      </div>
      <p className="kr-fine" style={{ marginTop: 10 }}>Draw with a mouse, finger or pen. Eraser removes whole strokes. Double-click empty space for a sticky note; double-click a board tab to rename it. Autosaved on this device.</p>
    </div>
  );
}
