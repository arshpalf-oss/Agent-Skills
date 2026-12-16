import { useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { LEVELS, ORIGIN_LABEL } from "./studyData";
import { useStudy } from "./studyStore";

/** Search every line of every built lecture. Enter opens the lecture at that line. */
export function Search({ onClose, onOpen }: { onClose: () => void; onOpen: (lec: string, line: string) => void }) {
  const [st] = useStudy();
  const [q, setQ] = useState(""); const [k, setK] = useState(0);
  const r = useRef<HTMLInputElement>(null);
  useEffect(() => r.current?.focus(), []);
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase(); if (t.length < 2) return [];
    const out: { lec: string; line: string; subject: string; title: string; sec: string; text: string; pri: number; origin: keyof typeof ORIGIN_LABEL }[] = [];
    for (const l of st.lectures) if (l.status === "built") for (const s of l.sections) for (const x of s.lines)
      if (x.text.toLowerCase().includes(t) || s.heading.toLowerCase().includes(t)) out.push({ lec: l.id, line: x.id, subject: l.subject, title: l.title, sec: s.heading, text: x.text, pri: x.pri, origin: x.origin });
    return out.sort((a, b) => (a.pri || 9) - (b.pri || 9)).slice(0, 40);
  }, [q, st.lectures]);
  const mark = (t: string) => { const i = t.toLowerCase().indexOf(q.trim().toLowerCase()); return i < 0 ? t : <>{t.slice(0, i)}<mark>{t.slice(i, i + q.trim().length)}</mark>{t.slice(i + q.trim().length)}</>; };
  const open = (h: (typeof hits)[number]) => { sfx.sPage(); onOpen(h.lec, h.line); };
  return (
    <div className="sd-modal" onClick={onClose} role="dialog" aria-modal="true" aria-label="Search notes">
      <div className="sd-sheet sd-search" onClick={(e) => e.stopPropagation()}>
        <input ref={r} value={q} onChange={(e) => { setQ(e.target.value); setK(0); }} placeholder="Search all your notes" aria-label="Search all notes"
          onKeyDown={(e) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowDown") { e.preventDefault(); setK((n) => Math.min(hits.length - 1, n + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setK((n) => Math.max(0, n - 1)); } else if (e.key === "Enter" && hits[k]) open(hits[k]); }} />
        <ul>
          {hits.map((h, n) => (
            <li key={h.line}><button className={n === k ? "on" : ""} onMouseEnter={() => setK(n)} onClick={() => open(h)}>
              <span className={`mk${h.pri}`}>{h.pri ? LEVELS[h.pri as 1 | 2 | 3].mark : "·"}</span>
              <span><b>{mark(h.text)}</b><small>{h.subject} · {h.title} · {h.sec} · {ORIGIN_LABEL[h.origin]}</small></span>
            </button></li>
          ))}
        </ul>
        {q.trim().length >= 2 && !hits.length && <p className="sd-sm" style={{ padding: "8px 4px" }}>No line matches "{q.trim()}". This is plain text matching, so try a shorter word.</p>}
        {q.trim().length < 2 && <p className="sd-sm" style={{ padding: "8px 4px" }}>Type two or more letters. Up and down to move, Enter to open, Esc to close.</p>}
      </div>
    </div>
  );
}
