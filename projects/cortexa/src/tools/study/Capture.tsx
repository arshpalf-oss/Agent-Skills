import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { LEVELS, SUBJECTS, buildSections, clock, isoOf, uid, type Keyword, type Lecture, type Pri } from "./studyData";
import { patchStudy, upsertLecture, useStudy } from "./studyStore";
import { aiReady, useAI } from "../../lib/ai";
import { AINotes } from "./AINotes";

const DRAFT = "draft";
const blank = (): Lecture => ({ id: DRAFT, subject: SUBJECTS[0], title: "", date: isoOf(new Date()), keywords: [], slides: [], secs: 0, status: "draft", sections: [] });

/** Capture: typed keywords stamped with the lecture clock, a simulated recorder, and Finish, which builds sample notes. */
export function Capture({ onBuilt }: { onBuilt: (id: string) => void }) {
  const [st] = useStudy(); const aiS = useAI(); const aiOn = aiReady("study", aiS);
  const draft = useMemo(() => st.lectures.find((l) => l.id === DRAFT) ?? blank(), [st.lectures]);
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(draft.secs);
  const [text, setText] = useState("");
  const [pri, setPri] = useState<Pri>(2);
  const [bars, setBars] = useState([3, 3, 3, 3, 3]);
  const [build, setBuild] = useState(false);
  const ringRef = useRef<SVGSVGElement>(null);
  const started = useRef<number | null>(draft.keywords.length ? Date.now() - draft.secs * 1000 : null);
  const save = (p: Partial<Lecture>) => upsertLecture({ ...draft, ...p });

  const now = () => (started.current === null ? 0 : Math.round((Date.now() - started.current) / 1000));
  useEffect(() => { const t = setInterval(() => { if (rec || started.current !== null) setSecs(now()); }, 1000); return () => clearInterval(t); });
  useEffect(() => { if (!rec) { setBars([3, 3, 3, 3, 3]); return; } const t = setInterval(() => setBars(Array.from({ length: 5 }, () => 4 + Math.random() * 16)), 130); return () => clearInterval(t); }, [rec]);

  const toggleRec = () => { if (started.current === null) started.current = Date.now(); sfx.sRec(!rec); setRec((r) => !r); };
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    let v = text.trim(); if (!v) return;
    let pp = pri; // quick marks: "!" in front = must-know, "~" = good to know
    if (v[0] === "!") { pp = 1; v = v.slice(1).trim(); } else if (v[0] === "~") { pp = 3; v = v.slice(1).trim(); }
    if (!v) return;
    if (started.current === null) started.current = Date.now();
    sfx.sTap();
    const k: Keyword = { id: uid(), t: now(), text: v, pri: pp };
    save({ keywords: [...draft.keywords, k], secs: now() }); setText("");
  };
  const setKw = (id: string, p: Partial<Keyword>) => save({ keywords: draft.keywords.map((k) => (k.id === id ? { ...k, ...p } : k)) });
  const finish = () => {
    if (!draft.keywords.length) return;
    setRec(false); setBuild(true); sfx.sPage();
    const id = uid();
    const secsTotal = now();
    const ticks = ringRef.current?.querySelectorAll("line");
    const o = { n: 0 };
    let last = -1;
    gsap.to(o, { n: 60, duration: 2.2, ease: "power1.inOut", onUpdate: () => { const i = Math.floor(o.n); if (i !== last) { last = i; ticks?.[i - 1]?.setAttribute("stroke", "#2b36ff"); if (i % 3 === 0) sfx.sBuild(i); } },
      onComplete: () => {
        const built: Lecture = { ...draft, id, title: draft.title.trim() || `${draft.subject} lecture`, secs: secsTotal, status: "built" };
        built.sections = buildSections(built, st.prefs);
        patchStudy((s) => ({ lectures: [built, ...s.lectures.filter((x) => x.id !== DRAFT)] }));
        sfx.sDone(); setBuild(false); started.current = null; onBuilt(id);
      } });
  };
  const discard = () => { patchStudy((s) => ({ lectures: s.lectures.filter((x) => x.id !== DRAFT) })); started.current = null; setSecs(0); setRec(false); };

  return (
    <>
      <h1 className="sd-h1" style={{ fontSize: "clamp(36px,5vw,72px)" }}>Capture a <i>lecture</i></h1>
      {aiOn && <div className="sd-cap" style={{ marginBottom: 18 }}><AINotes onBuilt={onBuilt} /></div>}
      <div className="sd-cap">
        <section className="sd-tile" data-rv>
          <p className="sd-label"><i />Lecture</p>
          <div className="sd-form">
            <label className="sd-field">Subject<select value={draft.subject} onChange={(e) => save({ subject: e.target.value })}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="sd-field">Title<input value={draft.title} onChange={(e) => save({ title: e.target.value })} placeholder="e.g. Capital structure" /></label>
            <label className="sd-field">Date<input type="date" value={draft.date} onChange={(e) => save({ date: e.target.value })} /></label>
            <label className="sd-field">Slides or PDF
              <input type="file" accept=".pdf,.ppt,.pptx,image/*" multiple onChange={(e) => save({ slides: Array.from(e.target.files ?? []).map((f) => f.name) })} />
            </label>
            {draft.slides.length > 0 && <p className="sd-note warn">Attached by name only: this build does not read the slide text.</p>}
          </div>
          <div className="sd-rec" style={{ marginTop: 22 }}>
            <button className={`sd-recbtn ${rec ? "on" : ""}`} onClick={toggleRec} aria-pressed={rec} aria-label={rec ? "Stop recording" : "Start recording"}><i /></button>
            <div className="sd-time">{clock(secs)}</div>
            <div className="sd-eq" aria-hidden="true">{bars.map((h, i) => <i key={i} style={{ height: h }} />)}</div>
            <p className="sd-note">Simulated recorder: no audio is captured in this build. The clock stamps your keywords.</p>
          </div>
        </section>
        <section className="sd-tile" data-rv>
          <p className="sd-label"><i />Keywords</p>
          <form className="sd-kwin" onSubmit={add}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a keyword, press Enter (start with ! for must-know)" aria-label="Keyword" autoFocus />
            <button className="sd-cta" type="submit" disabled={!text.trim()}>Add</button>
          </form>
          <div className="sd-pri" style={{ marginTop: 10 }} role="group" aria-label="Priority for the next keyword">
            {([1, 2, 3] as const).map((n) => <button key={n} className={pri === n ? "on" : ""} onClick={() => { setPri(n); sfx.sMark(n); }} title={LEVELS[n].name}><span className={`mk${n}`}>{LEVELS[n].mark}</span></button>)}
            <span className="sd-note" style={{ alignSelf: "center", marginLeft: 8 }}>{LEVELS[pri as 1 | 2 | 3].name}: marks your next keyword</span>
          </div>
          <ul className="sd-kws">
            {draft.keywords.slice().reverse().map((k) => (
              <li key={k.id} className={`p${k.pri}`}>
                <span className="t">{clock(k.t)}</span><span className="k">{k.text}</span>
                <span className="sd-pri">{([1, 2, 3] as const).map((n) => <button key={n} className={k.pri === n ? "on" : ""} onClick={() => { sfx.sMark(n); setKw(k.id, { pri: n }); }} aria-label={LEVELS[n].name}><span className={`mk${n}`}>{LEVELS[n].mark}</span></button>)}</span>
                <button className="sd-x" aria-label="Remove keyword" onClick={() => save({ keywords: draft.keywords.filter((x) => x.id !== k.id) })}>×</button>
              </li>
            ))}
          </ul>
          {!draft.keywords.length && <p className="sd-note" style={{ marginTop: 14 }}>Nothing yet. Keywords you type here are the backbone of the notes.</p>}
          <div style={{ display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap" }}>
            <button className="sd-cta acc" disabled={!draft.keywords.length} onClick={finish}>Finish and build notes</button>
            <button className="sd-ghost" disabled={!draft.keywords.length && !draft.title} onClick={discard}>Discard draft</button>
          </div>
          <p className="sd-note" style={{ marginTop: 12 }}>Sample build: your keywords are grouped by time and marked from what you chose. A real build would also use the audio and slides.</p>
        </section>
      </div>
      {build && (
        <div className="sd-build" role="status" aria-live="polite">
          <div>
            <svg ref={ringRef} width="200" height="200" viewBox="0 0 200 200" aria-hidden="true">
              {Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2 - Math.PI / 2, r2 = i % 5 ? 96 : 99; return <line key={i} x1={100 + Math.cos(a) * 86} y1={100 + Math.sin(a) * 86} x2={100 + Math.cos(a) * r2} y2={100 + Math.sin(a) * r2} stroke="rgba(20,20,22,.16)" strokeWidth={i % 5 ? 1.4 : 2} strokeLinecap="round" />; })}
            </svg>
            <p>Grouping keywords, marking priorities, writing the index…</p>
          </div>
        </div>
      )}
    </>
  );
}
