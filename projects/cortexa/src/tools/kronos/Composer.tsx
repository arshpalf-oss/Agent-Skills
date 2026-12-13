import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { reducedMotion } from "../../lib/motion";
import { longDate } from "./data";
import type { Mark } from "./marks";
import { PIECES, type PieceType } from "./pieces";

type Props = { date: string; piece: PieceType; existing?: Mark; onSave: (piece: PieceType, text: string) => void; onDelete: () => void; onClose: () => void };

/** Leave a bookmark on a date: pick the piece (its type is the kind of reminder) and write the note that unrolls on hover. */
export function Composer({ date, piece, existing, onSave, onDelete, onClose }: Props) {
  const [p, setP] = useState<PieceType>(existing?.piece ?? piece);
  const [text, setText] = useState(existing?.text ?? "");
  const box = useRef<HTMLDivElement>(null);
  const meta = PIECES.find((x) => x.id === p)!;
  useEffect(() => {
    if (reducedMotion()) return;
    const c = gsap.fromTo(box.current, { y: 24, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: "expo.out" });
    return () => { c.kill(); };
  }, []);
  const ok = text.trim().length > 0;
  return (
    <div className="kr-modal" role="dialog" aria-modal="true" aria-label="Leave a bookmark">
      <div className="kr-scrim" onClick={onClose} />
      <div className="kr-book kr-compose" ref={box}>
        <button className="kr-x" onClick={onClose} aria-label="Close">×</button>
        <p className="kr-eyebrow">Bookmark · {longDate(date)}</p>
        <h2><em className="kr-serif">{meta.label}</em> <span className="kr-meaning">{meta.meaning}</span></h2>
        <div className="kr-pieces" role="radiogroup" aria-label="Piece">
          {PIECES.map((x) => (
            <button key={x.id} role="radio" aria-checked={p === x.id} className={p === x.id ? "on" : ""} onClick={() => { sfx.kTick(true); setP(x.id); }}>
              <b aria-hidden="true">{x.glyph}</b><span>{x.meaning}</span>
            </button>
          ))}
        </div>
        <label className="kr-lbl">Note, unrolls when you hover the date
          <textarea autoFocus rows={4} value={text} maxLength={220} placeholder="What should future you know on this day?" onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && ok) { onSave(p, text.trim()); } }} />
        </label>
        <div className="kr-book-foot">
          {existing ? <button className="kr-btn ghost" onClick={onDelete}>Remove bookmark</button> : <span className="kr-fine">{text.length}/220</span>}
          <button className="kr-btn brass" disabled={!ok} onClick={() => { sfx.kClunk(true); onSave(p, text.trim()); }}>Place {meta.label.toLowerCase()}</button>
        </div>
      </div>
    </div>
  );
}
