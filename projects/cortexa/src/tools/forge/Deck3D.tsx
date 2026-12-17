import { useEffect, useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { THEMES, type FDoc, type ThemeId } from "./forgeData";

/** Cover-flow of the outline as slides. Click a side card to bring it forward, click the front card to flip it and see notes or table rows. */
export function Deck3D({ doc, theme }: { doc: FDoc; theme: ThemeId }) {
  const th = THEMES[theme]; const cards = [{ h: doc.title, sub: doc.subtitle, b: [] as string[], notes: [] as string[], table: undefined as string[][] | undefined, cover: true }, ...doc.blocks.slice(0, 14).map((b) => ({ h: b.heading, sub: "", b: b.bullets.length ? b.bullets : b.paras, notes: b.notes, table: b.table, cover: false }))];
  const [at, setAt] = useState(0); const [flip, setFlip] = useState(-1); const drag = useRef<{ x: number; a: number; moved: boolean } | null>(null); const moved = useRef(false);
  const a = Math.min(at, cards.length - 1);
  useEffect(() => { setFlip(-1); }, [a]);
  const go = (d: number) => { const n = Math.max(0, Math.min(cards.length - 1, a + d)); if (n !== a) { sfx.fCrank(n); setAt(n); } };
  return (
    <div className="fg-deck" tabIndex={0} role="group" aria-label="Slide preview" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, a, moved: false }; }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) > 6) { d.moved = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } if (d.moved) { const n = Math.max(0, Math.min(cards.length - 1, d.a - Math.round(dx / 90))); if (n !== a) { sfx.fCrank(n); setAt(n); } } }}
      onPointerUp={() => { moved.current = !!drag.current?.moved; drag.current = null; }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("button")) return; if (moved.current) { moved.current = false; return; }
        const r = e.currentTarget.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), w = Math.min(115, r.width * 0.3);
        if (Math.abs(dx) <= w) { sfx.fCrank(2); setFlip(flip === a ? -1 : a); } else { sfx.fClank(); go(Math.sign(dx) * Math.max(1, Math.round((Math.abs(dx) - w) / 70))); }
      }}>
      <div className="fg-deck-3d">
        {cards.map((c, i) => {
          const d = i - a, ad = Math.abs(d);
          return (
            <div key={i} className={`fg-slide ${d === 0 ? "front" : ""}`} style={{ ["--bg" as string]: "#" + th.bg, ["--fgc" as string]: "#" + th.fg, ["--ac" as string]: "#" + th.acc, ["--mu" as string]: "#" + th.mut, transform: `translateX(${d === 0 ? 0 : d * 96 + Math.sign(d) * 48}px) translateZ(${-ad * 90}px) rotateY(${Math.max(-1, Math.min(1, d)) * -52}deg) ${flip === i ? "rotateY(180deg)" : ""}`, zIndex: 50 - ad, opacity: ad > 4 ? 0 : 1 }}>
              <div className="fg-face">
                <i className="fg-bar" />
                <h5>{c.h}</h5>
                {c.cover ? <p className="sub">{c.sub}</p> : <ul>{c.b.slice(0, 4).map((x, k) => <li key={k}>{x}</li>)}</ul>}
                {c.table && <div className="fg-mini">{c.table.slice(0, 4).map((r, k) => <span key={k}>{r.slice(0, 4).join(" · ")}</span>)}</div>}
                <small>{i + 1} / {cards.length}</small>
              </div>
              <div className="fg-face back"><h6>Back of slide</h6>{c.notes.length ? c.notes.map((n, k) => <p key={k}>{n}</p>) : <p>No speaker notes. Add a line starting with &gt; under this section.</p>}{c.table && <p>{c.table.length} table rows</p>}</div>
            </div>
          );
        })}
      </div>
      <button className="fg-arrow l" aria-label="Previous slide" onClick={() => go(-1)}>‹</button>
      <button className="fg-arrow r" aria-label="Next slide" onClick={() => go(1)}>›</button>
    </div>
  );
}
