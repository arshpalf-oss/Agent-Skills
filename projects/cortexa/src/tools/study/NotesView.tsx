import { useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { LEVELS, ORIGIN_LABEL, clock, type Lecture, type Line, type Pri } from "./studyData";
import { download, toCardsCsv, toMarkdown } from "./exportMd";
import { Handoff } from "./Handoff";
import { patchStudy, upsertLecture, useStudy } from "./studyStore";

type Mode = "all" | "l1" | "l12";
const next = (p: Pri): Pri => (p === 1 ? 2 : p === 2 ? 3 : p === 3 ? 0 : 1);
const mark = (p: Pri) => (p === 0 ? "·" : LEVELS[p].mark);
const shows = (p: Pri, m: Mode) => m === "all" || (m === "l1" ? p === 1 : p === 1 || p === 2);

function Area({ v, on }: { v: string; on: (s: string) => void }) {
  const r = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const e = r.current; if (e) { e.style.height = "0"; e.style.height = e.scrollHeight + "px"; } }, [v]);
  return <textarea ref={r} rows={1} value={v} onChange={(e) => on(e.target.value)} aria-label="Edit line" />;
}

/** Notes viewer: index, three priority levels, revision mode, click a marker to change a level (remembered by text). */
export function NotesView({ id, focus, onPick, onExam, onKronos }: { id: string | null; focus: string | null; onPick: (id: string) => void; onExam: () => void; onKronos: () => void }) {
  const [st] = useStudy();
  const built = st.lectures.filter((l) => l.status === "built");
  const l: Lecture | undefined = built.find((x) => x.id === id) ?? built[0];
  const [mode, setMode] = useState<Mode>("all");
  const [send, setSend] = useState(false);
  useEffect(() => { if (!focus) return; const t = setTimeout(() => { const e = document.querySelector(`[data-line="${focus}"]`); e?.scrollIntoView({ block: "center", behavior: "smooth" }); e?.classList.add("found"); }, 350); return () => clearTimeout(t); }, [focus, id]);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const counts = useMemo(() => { const a = l ? l.sections.flatMap((s) => s.lines) : []; return [1, 2, 3].map((n) => a.filter((x) => x.pri === n).length); }, [l]);
  if (!l) return <div className="sd-tile"><p className="sd-label"><i />Notes</p><p className="sd-sm">No built lectures yet. Capture one and press Finish.</p></div>;

  const setLine = (secId: string, line: Line, p: Partial<Line>) => upsertLecture({ ...l, sections: l.sections.map((s) => (s.id === secId ? { ...s, lines: s.lines.map((x) => (x.id === line.id ? { ...x, ...p } : x)) } : s)) });
  const cycle = (secId: string, line: Line) => {
    const p = next(line.pri); sfx.sMark(p === 0 ? 3 : p);
    setLine(secId, line, { pri: p });
    patchStudy((s) => ({ prefs: { ...s.prefs, [line.text.trim().toLowerCase()]: p } }));
  };
  const setMd = (m: Mode) => { sfx.sTap(); setMode(m); };
  const go = (sid: string) => { sfx.sPage(); refs.current[sid]?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };

  return (
    <div className="sd-nv">
      <nav className="sd-toc" aria-label="Index">
        <p className="sd-label"><i />Index</p>
        {l.sections.map((s, i) => <button key={s.id} onClick={() => go(s.id)}>{i + 1}. {s.heading}</button>)}
        <button onClick={onExam} style={{ color: "var(--accent)" }}>Exam sheets →</button>
      </nav>
      <div>
        <div className="sd-nbar">
          <select value={l.id} onChange={(e) => onPick(e.target.value)} aria-label="Lecture" className="sd-ghost" style={{ maxWidth: 320 }}>
            {built.map((x) => <option key={x.id} value={x.id}>{x.subject}: {x.title}</option>)}
          </select>
          <div className="sd-seg" role="group" aria-label="Revision mode">
            <button className={mode === "all" ? "on" : ""} onClick={() => setMd("all")}>All notes</button>
            <button className={mode === "l1" ? "on" : ""} onClick={() => setMd("l1")}>Revise: ★ only</button>
            <button className={mode === "l12" ? "on" : ""} onClick={() => setMd("l12")}>Revise: ★ ●</button>
          </div>
          <button className="sd-cta acc" onClick={() => { sfx.sTap(); setSend(true); }}>Send to Kronos</button>
          <button className="sd-ghost" onClick={() => { sfx.sTap(); download(`${l.subject} ${l.title}.md`, toMarkdown(l), "text/markdown"); }}>Markdown</button>
          <button className="sd-ghost" onClick={() => { sfx.sTap(); download(`${l.subject} ${l.title} cards.csv`, toCardsCsv(l), "text/csv"); }}>Cards CSV</button>
          <button className="sd-ghost" onClick={() => window.print()}>Print / PDF</button>
        </div>
        <p className="sd-sm" style={{ marginBottom: 18 }}>{counts[0]} must-know · {counts[1]} important · {counts[2]} good to know{l.sample ? " · hand-written sample, not generated from a real lecture" : ""}. Click a marker to change its level; the change is remembered for that line.</p>
        {l.sections.map((s) => (
          <section key={s.id} className="sd-sec" ref={(e) => { refs.current[s.id] = e; }}>
            <h2>{s.heading}</h2>
            {mode !== "all" && !s.lines.some((x) => shows(x.pri, mode)) && <p className="sd-sm">Nothing at this level in this section.</p>}
            {s.lines.map((x) => (
              <div key={x.id} data-line={x.id} className={`sd-line p${x.pri} ${x.origin === "web" ? "web" : ""} ${shows(x.pri, mode) ? "" : "hide"}`}>
                <button className={`mkb mk${x.pri}`} onClick={() => cycle(s.id, x)} aria-label={`Priority ${x.pri === 0 ? "detail" : LEVELS[x.pri].name}. Click to change`}>{mark(x.pri)}</button>
                <div>
                  <Area v={x.text} on={(t) => setLine(s.id, x, { text: t })} />
                  <em>{ORIGIN_LABEL[x.origin]}{x.ts !== undefined ? ` · ${clock(x.ts)}` : ""}{x.origin === "web" && x.src ? ` · ${x.src}` : ""}</em>
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
      {send && <Handoff lecture={l} onClose={() => setSend(false)} onKronos={onKronos} />}
    </div>
  );
}
