import { useMemo, useState } from "react";
import { sfx } from "../../lib/audio";
import { LEVELS, isoOf, addDays, likely, practice, schedule, type Lecture } from "./studyData";
import { useStudy } from "./studyStore";
import { Handoff } from "./Handoff";

type Tab = "sum" | "qa" | "likely" | "plan";
/** Exam sheets from one built lecture: summary, practice Q&A, likely questions (a guess), revision schedule. */
export function ExamSheets({ id, onPick, onKronos }: { id: string | null; onPick: (id: string) => void; onKronos: () => void }) {
  const [st] = useStudy();
  const built = st.lectures.filter((l) => l.status === "built");
  const l: Lecture | undefined = built.find((x) => x.id === id) ?? built[0];
  const [tab, setTab] = useState<Tab>("sum");
  const today = isoOf(new Date());
  const [exam, setExam] = useState(addDays(today, 10));
  const [open, setOpen] = useState(false);
  const qa = useMemo(() => (l ? practice(l) : []), [l]);
  const lk = useMemo(() => (l ? likely(l) : []), [l]);
  const okDate = exam > today;
  const plan = useMemo(() => (l && okDate ? schedule(l, exam, today) : []), [l, exam, okDate, today]);
  if (!l) return <div className="sd-tile"><p className="sd-label"><i />Exam sheets</p><p className="sd-sm">Build a lecture first, exam sheets come from its notes.</p></div>;
  const T = (t: Tab, n: string) => <button className={tab === t ? "on" : ""} onClick={() => { sfx.sTap(); setTab(t); }}>{n}</button>;
  return (
    <>
      <div className="sd-nbar">
        <select value={l.id} onChange={(e) => onPick(e.target.value)} aria-label="Lecture" className="sd-ghost" style={{ maxWidth: 320 }}>
          {built.map((x) => <option key={x.id} value={x.id}>{x.subject}: {x.title}</option>)}
        </select>
        <div className="sd-seg" role="tablist">{T("sum", "Summary")}{T("qa", "Practice Q&A")}{T("likely", "Likely questions")}{T("plan", "Revision schedule")}</div>
      </div>
      {tab === "sum" && (
        <div className="sd-two">
          {l.sections.map((s) => { const ls = s.lines.filter((x) => x.pri === 1 || x.pri === 2); return (
            <section key={s.id} className="sd-tile" data-rv>
              <p className="sd-label"><i />{s.heading}</p>
              {ls.length ? ls.map((x) => <div key={x.id} className={`sd-line p${x.pri}`}><span className={`mkb mk${x.pri}`}>{LEVELS[x.pri as 1 | 2].mark}</span><div>{x.text}</div></div>) : <p className="sd-sm">No level 1 or 2 lines in this section.</p>}
            </section>); })}
        </div>
      )}
      {tab === "qa" && (
        <section className="sd-tile">
          <p className="sd-label"><i />Practice Q&A from your own notes</p>
          {qa.length ? qa.map((q, i) => <div key={i} className="sd-qa"><b>{q.q}</b><details><summary>Show answer</summary><p>{q.a}</p></details>{q.thin && <p className="sd-note warn">Thin: only a keyword was captured.</p>}</div>) : <p className="sd-sm">No level 1 or 2 lines to build questions from.</p>}
        </section>
      )}
      {tab === "likely" && (
        <section className="sd-tile">
          <p className="sd-label"><i />Likely exam questions</p>
          <p className="sd-note warn">A guess, not a prediction. Ranked only by your priorities and where a line came from; it cannot know your teacher's paper.</p>
          {lk.map((q, i) => <div key={q.id} className="sd-qa"><b>{i + 1}. {q.kind}</b><p>{q.text}</p></div>)}
        </section>
      )}
      {tab === "plan" && (
        <section className="sd-tile">
          <p className="sd-label"><i />Revision schedule</p>
          <label className="sd-field" style={{ maxWidth: 220 }}>Exam date<input type="date" value={exam} onChange={(e) => setExam(e.target.value)} /></label>
          {!okDate && <p className="sd-note warn">Pick a date after today.</p>}
          {plan.map((p) => <div key={p.id} className="sd-row" style={{ cursor: "default" }}><span className="t">{p.date.slice(5)}</span><span /><span><b>{p.title}</b><small>{p.time}</small></span></div>)}
          <div style={{ marginTop: 18 }}><button className="sd-cta acc" disabled={!plan.length} onClick={() => setOpen(true)}>Review and send to Kronos</button></div>
          <p className="sd-note" style={{ marginTop: 10 }}>Nothing is saved to Kronos until you confirm each session.</p>
        </section>
      )}
      {open && <Handoff lecture={l} sessions={plan} onClose={() => setOpen(false)} onKronos={onKronos} />}
    </>
  );
}
