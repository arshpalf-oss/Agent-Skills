import { useEffect, useRef } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { diagramSvg, svgDataUrl } from "./diagramSvg";
import { pickImage } from "./imgUtil";
import type { Diagram } from "./notesStore";

type Props = { pages: string[]; imgs: Record<string, string[]>; diagram: Diagram; leaf: number; onPages: (p: string[]) => void; onImgs: (i: Record<string, string[]>) => void; onLeaf: (n: number) => void };

/** A notebook in CSS 3D: cover swings open, leaves flip. leaf = flipped leaves; -1 would be closed, so we use open flag via leaf >= 0 and a separate closed state. */
export function NotesBook({ pages, imgs, diagram, leaf, onPages, onImgs, onLeaf, open, onOpen }: Props & { open: boolean; onOpen: (v: boolean) => void }) {
  const leaves = pages.length / 2;
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // animate the cover and each leaf toward its target angle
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

  const go = (n: number) => { const t = Math.max(0, Math.min(leaves, n)); if (t === leaf) return; sfx.paper(t > leaf); onLeaf(t); };
  const set = (i: number, v: string) => { const p = pages.slice(); p[i] = v; onPages(p); };
  const add = () => { sfx.kClunk(true); onPages([...pages, "", ""]); setTimeout(() => onLeaf(leaves), 30); };
  // new images and diagrams go on the right-hand visible page (or the left one at the very end)
  const target = leaf * 2 < pages.length ? leaf * 2 : pages.length - 1;
  const addImg = (src: string) => { sfx.paper(true); onImgs({ ...imgs, [target]: [...(imgs[target] ?? []), src] }); };
  const attach = async () => { if (!open) return; const s = await pickImage(); if (s) addImg(s); };
  const insertDiagram = () => { const svg = diagramSvg(diagram); if (svg && open) addImg(svgDataUrl(svg)); };
  const rmImg = (p: number, k: number) => { sfx.kTick(false); onImgs({ ...imgs, [p]: (imgs[p] ?? []).filter((_, j) => j !== k) }); };
  const strip = (p: number) => (imgs[p]?.length ? (
    <div className="nb-imgs">{imgs[p].map((s, k) => <figure key={k}><img src={s} alt="" draggable={false} /><button aria-label="Remove image" onClick={() => rmImg(p, k)}>×</button></figure>)}</div>
  ) : null);
  const tstyle = (p: number) => (imgs[p]?.length ? { height: "55%" } : undefined);
  const visible = (i: number) => open && (i === leaf * 2 || i === leaf * 2 - 1);

  return (
    <div className="nb nt-pane" ref={root}>
      <div className="nb-stage">
        <div className="nb-book" style={{ transform: open ? undefined : "translateX(50%)" }}>
          <div className="nb-base"><span className="nb-lines" /></div>
          {Array.from({ length: leaves }, (_, i) => (
            <div className="nb-leaf" key={i}>
              <div className="nb-face nb-front">
                <textarea style={tstyle(i * 2)} aria-label={`Page ${i * 2 + 1}`} tabIndex={visible(i * 2) ? 0 : -1} value={pages[i * 2]} onChange={(e) => set(i * 2, e.target.value)} placeholder={i === 0 ? "Start writing…" : ""} spellCheck />
                {strip(i * 2)}<i className="nb-no">{i * 2 + 1}</i>
                <button className="nb-corner" tabIndex={visible(i * 2) ? 0 : -1} aria-label="Next page" onClick={() => go(i + 1)} />
              </div>
              <div className="nb-face nb-back">
                <textarea style={tstyle(i * 2 + 1)} aria-label={`Page ${i * 2 + 2}`} tabIndex={visible(i * 2 + 1) ? 0 : -1} value={pages[i * 2 + 1]} onChange={(e) => set(i * 2 + 1, e.target.value)} spellCheck />
                {strip(i * 2 + 1)}<i className="nb-no">{i * 2 + 2}</i>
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
      <div className="nb-ctl">
        <button className="kr-btn" disabled={!open || leaf === 0} onClick={() => go(leaf - 1)}>← Prev</button>
        <span className="kr-fine">{open ? (leaf === 0 ? `Page 1 of ${pages.length}` : leaf >= leaves ? `Page ${pages.length} of ${pages.length}` : `Pages ${leaf * 2}–${leaf * 2 + 1} of ${pages.length}`) : "Closed"}</span>
        <button className="kr-btn" disabled={!open || leaf >= leaves} onClick={() => go(leaf + 1)}>Next →</button>
        <button className="kr-btn" onClick={add}>+ Add pages</button>
        <button className="kr-btn" disabled={!open} onClick={attach} title={`Adds to page ${target + 1}`}>+ Image</button>
        <button className="kr-btn" disabled={!open || !diagram.nodes.length} onClick={insertDiagram} title={`Adds your current diagram to page ${target + 1}`}>+ Diagram</button>
        <button className="kr-btn ghost" onClick={() => { sfx.paper(false); if (open) { onLeaf(0); setTimeout(() => onOpen(false), 650); } else onOpen(true); }}>{open ? "Close book" : "Open book"}</button>
      </div>
    </div>
  );
}
