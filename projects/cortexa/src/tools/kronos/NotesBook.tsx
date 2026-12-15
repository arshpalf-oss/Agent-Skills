import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { longDate } from "./data";
import { diagramSvg, svgDataUrl } from "./diagramSvg";
import { pickImage } from "./imgUtil";
import { uid, type Diagram, type PImg, type PageLink } from "./notesStore";

type Props = {
  pages: string[]; imgs: Record<string, PImg[]>; links: PageLink[]; diagram: Diagram; leaf: number; date: string;
  open: boolean; flash: { page: number; n: number } | null;
  onOpen: (v: boolean) => void; onPages: (p: string[]) => void; onImgs: (i: Record<string, PImg[]>) => void; onLinks: (l: PageLink[]) => void; onLeaf: (n: number) => void; onDay: (date: string) => void;
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A picture lying on a page: drag to move, corner to resize, lock to pin it so you can write across it. */
function Float({ m, onChange, onRemove }: { m: PImg; onChange: (p: Partial<PImg>) => void; onRemove: () => void }) {
  const g = useRef<{ kind: "mv" | "rs"; sx: number; sy: number; x: number; y: number; w: number; fw: number; fh: number } | null>(null);
  const down = (e: React.PointerEvent, kind: "mv" | "rs") => {
    if (m.locked) return;
    e.stopPropagation(); e.preventDefault();
    const face = (e.currentTarget as HTMLElement).closest(".nb-face")!.getBoundingClientRect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    document.body.classList.add("kr-noselect");
    g.current = { kind, sx: e.clientX, sy: e.clientY, x: m.x, y: m.y, w: m.w, fw: face.width || 1, fh: face.height || 1 };
  };
  const move = (e: React.PointerEvent) => {
    const d = g.current; if (!d) return;
    const dx = (e.clientX - d.sx) / d.fw, dy = (e.clientY - d.sy) / d.fh;
    if (d.kind === "mv") onChange({ x: clamp(d.x + dx, 0, 1 - m.w), y: clamp(d.y + dy, 0, 0.95) });
    else onChange({ w: clamp(d.w + dx, 0.12, 1 - d.x) });
  };
  const up = () => { g.current = null; document.body.classList.remove("kr-noselect"); };
  return (
    <figure className={`nb-fl ${m.locked ? "locked" : ""}`} style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%`, width: `${m.w * 100}%` }}
      onPointerDown={(e) => down(e, "mv")} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <img src={m.src} alt="" draggable={false} />
      <button className="lk" aria-pressed={m.locked} aria-label={m.locked ? "Unlock image" : "Lock image in place"} title={m.locked ? "Unlock" : "Lock in place"}
        onPointerDown={(e) => e.stopPropagation()} onClick={() => { sfx.kClunk(!m.locked); onChange({ locked: !m.locked }); }}>{m.locked ? "🔒" : "🔓"}</button>
      {!m.locked && <>
        <button className="rm" aria-label="Remove image" onPointerDown={(e) => e.stopPropagation()} onClick={onRemove}>×</button>
        <i className="rs" onPointerDown={(e) => down(e, "rs")} aria-label="Resize image" />
      </>}
    </figure>
  );
}

/** A notebook in CSS 3D: the cover swings open and leaves flip. Pages carry text, floating pictures and links to days. */
export function NotesBook({ pages, imgs, links, diagram, leaf, date, open, flash, onOpen, onPages, onImgs, onLinks, onLeaf, onDay }: Props) {
  const leaves = pages.length / 2;
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const [lp, setLp] = useState(false);
  const [lpage, setLpage] = useState(0);
  const [ldate, setLdate] = useState(date);
  const [ltopic, setLtopic] = useState("");

  useEffect(() => {
    const el = root.current; if (!el) return;
    const dur = first.current ? 0 : 0.85;
    gsap.to(el.querySelector(".nb-cover"), { rotateY: open ? -180 : 0, duration: first.current ? 0 : 1.1, ease: "power3.inOut" });
    gsap.to(el.querySelector(".nb-book"), { xPercent: open ? 0 : 50, duration: first.current ? 0 : 1.1, ease: "power3.inOut" });
    el.querySelectorAll<HTMLElement>(".nb-leaf").forEach((l, i) => {
      const flipped = open && i < leaf;
      gsap.to(l, { rotateY: flipped ? -180 : 0, duration: dur, ease: "power2.inOut", overwrite: true });
      l.style.zIndex = String(flipped ? i + 1 : leaves - i);
    });
    (el.querySelector(".nb-cover") as HTMLElement).style.zIndex = open ? "0" : String(leaves + 5);
    first.current = false;
  }, [open, leaf, leaves]);

  // after jumping from the Day tab, glow the page that was asked for
  useEffect(() => {
    if (!flash || !open) return;
    const t = setTimeout(() => {
      const f = root.current?.querySelector<HTMLElement>(`.nb-face[data-p="${flash.page}"]`);
      if (!f) return; f.classList.remove("nb-flash"); void f.offsetWidth; f.classList.add("nb-flash");
    }, 1000);
    return () => clearTimeout(t);
  }, [flash, open]);

  const go = (n: number) => { const t = Math.max(0, Math.min(leaves, n)); if (t === leaf) return; sfx.paper(t > leaf); onLeaf(t); };
  const set = (i: number, v: string) => { const p = pages.slice(); p[i] = v; onPages(p); };
  const add = () => { sfx.kClunk(true); onPages([...pages, "", ""]); setTimeout(() => onLeaf(leaves), 30); };

  // new pictures and diagrams land on the right-hand visible page (the left one at the very end)
  const target = leaf * 2 < pages.length ? leaf * 2 : pages.length - 1;
  const addImg = (src: string, w: number) => {
    sfx.paper(true);
    const n = imgs[target]?.length ?? 0;
    onImgs({ ...imgs, [target]: [...(imgs[target] ?? []), { id: uid(), src, x: 0.08 + n * 0.05, y: 0.4 + n * 0.05, w, locked: false }] });
  };
  const attach = async () => { if (!open) return; const s = await pickImage(); if (s) addImg(s, 0.6); };
  const insertDiagram = () => { const svg = diagramSvg(diagram); if (svg && open) addImg(svgDataUrl(svg), 0.8); };
  const upd = (p: number, id: string, patch: Partial<PImg>) => onImgs({ ...imgs, [p]: (imgs[p] ?? []).map((m) => (m.id === id ? { ...m, ...patch } : m)) });
  const rm = (p: number, id: string) => { sfx.kTick(false); onImgs({ ...imgs, [p]: (imgs[p] ?? []).filter((m) => m.id !== id) }); };
  const all = Object.values(imgs).flat();
  const anyOpen = all.some((m) => !m.locked);
  const lockAll = () => { sfx.kClunk(anyOpen); const o: Record<string, PImg[]> = {}; for (const [k, v] of Object.entries(imgs)) o[k] = v.map((m) => ({ ...m, locked: anyOpen })); onImgs(o); };
  const floats = (p: number) => (imgs[p] ?? []).map((m) => <Float key={m.id} m={m} onChange={(x) => upd(p, m.id, x)} onRemove={() => rm(p, m.id)} />);

  const visible = (i: number) => open && (i === leaf * 2 || i === leaf * 2 - 1);
  const vis = [leaf * 2 - 1, leaf * 2].filter((p) => open && p >= 0 && p < pages.length);
  const here = links.filter((l) => vis.includes(l.page));
  const openLink = () => {
    sfx.kTick(true); setLpage(target); setLdate(date);
    setLtopic((pages[target] ?? "").split("\n").find((l) => l.trim())?.trim().slice(0, 60) ?? "");
    setLp((v) => !v);
  };
  const addLink = () => {
    if (!ldate) return;
    sfx.kClunk(true);
    onLinks([...links, { id: uid(), page: lpage, date: ldate, title: ltopic.trim() || `Page ${lpage + 1}` }]); setLp(false);
  };

  return (
    <div className="nb nt-pane" ref={root}>
      <div className="nb-stage">
        <div className="nb-book" style={{ transform: open ? undefined : "translateX(50%)" }}>
          <div className="nb-base"><span className="nb-lines" /></div>
          {Array.from({ length: leaves }, (_, i) => (
            <div className="nb-leaf" key={i}>
              <div className="nb-face nb-front" data-p={i * 2}>
                <textarea aria-label={`Page ${i * 2 + 1}`} tabIndex={visible(i * 2) ? 0 : -1} value={pages[i * 2]} onChange={(e) => set(i * 2, e.target.value)} placeholder={i === 0 ? "Start writing…" : ""} spellCheck />
                {floats(i * 2)}<i className="nb-no">{i * 2 + 1}</i>
                {links.some((l) => l.page === i * 2) && <span className="nb-tag" aria-hidden="true">Day</span>}
                <button className="nb-corner" tabIndex={visible(i * 2) ? 0 : -1} aria-label="Next page" onClick={() => go(i + 1)} />
              </div>
              <div className="nb-face nb-back" data-p={i * 2 + 1}>
                <textarea aria-label={`Page ${i * 2 + 2}`} tabIndex={visible(i * 2 + 1) ? 0 : -1} value={pages[i * 2 + 1]} onChange={(e) => set(i * 2 + 1, e.target.value)} spellCheck />
                {floats(i * 2 + 1)}<i className="nb-no">{i * 2 + 2}</i>
                {links.some((l) => l.page === i * 2 + 1) && <span className="nb-tag" aria-hidden="true">Day</span>}
                <button className="nb-corner l" tabIndex={visible(i * 2 + 1) ? 0 : -1} aria-label="Previous page" onClick={() => go(i)} />
              </div>
            </div>
          ))}
          <div className="nb-cover" onClick={() => { if (!open) { sfx.kClunk(true); onOpen(true); } }} role="button" tabIndex={open ? -1 : 0} aria-label="Open notebook" onKeyDown={(e) => { if (e.key === "Enter" && !open) onOpen(true); }}>
            <div className="nb-cf"><em>Notes</em><small>Axiom · Kronos</small><i className="nb-band" /></div>
            <div className="nb-cb" />
          </div>
        </div>
      </div>
      {here.length > 0 && (
        <div className="nb-links" aria-label="Days linked to these pages">
          {here.map((l) => (
            <span key={l.id} className="nb-chip">
              <button onClick={() => { sfx.paper(true); onDay(l.date); }} title="Open this day">p.{l.page + 1} · {longDate(l.date)} · {l.title}</button>
              <button aria-label="Remove link" onClick={() => { sfx.kTick(false); onLinks(links.filter((x) => x.id !== l.id)); }}>×</button>
            </span>
          ))}
        </div>
      )}
      {lp && (
        <div className="nb-linkform" role="group" aria-label="Link a page to a day">
          <label>Page <select value={lpage} onChange={(e) => setLpage(+e.target.value)}>{pages.map((_, i) => <option key={i} value={i}>{i + 1}</option>)}</select></label>
          <label>Day <input type="date" value={ldate} onChange={(e) => setLdate(e.target.value)} /></label>
          <label className="grow">Topic <input type="text" value={ltopic} onChange={(e) => setLtopic(e.target.value)} placeholder="What this page is about" onKeyDown={(e) => { if (e.key === "Enter") addLink(); }} /></label>
          <button className="kr-btn brass" onClick={addLink} disabled={!ldate}>Link</button>
          <button className="kr-btn ghost" onClick={() => setLp(false)}>Cancel</button>
        </div>
      )}
      <div className="nb-ctl">
        <button className="kr-btn" disabled={!open || leaf === 0} onClick={() => go(leaf - 1)}>← Prev</button>
        <span className="kr-fine">{open ? (leaf === 0 ? `Page 1 of ${pages.length}` : leaf >= leaves ? `Page ${pages.length} of ${pages.length}` : `Pages ${leaf * 2}–${leaf * 2 + 1} of ${pages.length}`) : "Closed"}</span>
        <button className="kr-btn" disabled={!open || leaf >= leaves} onClick={() => go(leaf + 1)}>Next →</button>
        <button className="kr-btn" onClick={add}>+ Add pages</button>
        <button className="kr-btn" disabled={!open} onClick={() => void attach()} title={`Adds to page ${target + 1}`}>+ Image</button>
        <button className="kr-btn" disabled={!open || !diagram.nodes.length} onClick={insertDiagram} title={`Adds your current diagram to page ${target + 1}`}>+ Diagram</button>
        <button className="kr-btn" disabled={!all.length} onClick={lockAll} title="Lock or unlock every picture in the notebook">{anyOpen ? "Lock all images" : "Unlock all images"}</button>
        <button className={`kr-btn ${lp ? "on" : ""}`} disabled={!open} onClick={openLink} title="Make this page open from a day on the Day tab">Link to a day</button>
        <button className="kr-btn ghost" onClick={() => { sfx.paper(false); if (open) { onLeaf(0); setTimeout(() => onOpen(false), 650); } else onOpen(true); }}>{open ? "Close book" : "Open book"}</button>
      </div>
    </div>
  );
}
