import { Prism } from "./Prism";
import { cardsOf } from "./Cards";
import { isoOf } from "./studyData";
import { useStudy } from "./studyStore";
import { Orbit } from "./Orbit";
import { Stack } from "./Stack";
import { LEVELS, SUBJECTS, ORIGIN_LABEL, type Lecture, type Sent } from "./studyData";

type Props = { lectures: Lecture[]; sent: Sent[]; onGo: (v: "capture" | "notes" | "exam" | "cards") => void; onPaste: () => void; onSubject: (s: string) => void; onOpen: (id: string, v: "notes" | "exam") => void };
const HEAD = "Every lecture, kept.";

/** The desk: paper tiles with the subjects, a way in to capture, recent lectures, the priority key and what has gone to Kronos. */
export function Desk({ lectures, sent, onGo, onOpen, onPaste, onSubject }: Props) {
  const [st] = useStudy();
  const today = isoOf(new Date());
  const built = lectures.filter((l) => l.status === "built");
  const per = SUBJECTS.map((s) => ({ s, n: built.filter((l) => l.subject === s).length, lv1: built.filter((l) => l.subject === s).reduce((a, l) => a + l.sections.flatMap((x) => x.lines).filter((x) => x.pri === 1).length, 0) }));
  const covered = per.filter((p) => p.n > 0).length;
  const lit = Math.round((covered / SUBJECTS.length) * 60);
  const allCards = built.flatMap((l) => cardsOf(l, 1));
  const due = allCards.filter((c) => !st.cards[c.id] || st.cards[c.id].due <= today).length;
  const lines = built.flatMap((l) => l.sections.flatMap((s) => s.lines));
  return (
    <>
      <h1 className="sd-h1" aria-label={HEAD}>{HEAD.split("").map((c, i) => <span key={i} className="sd-ch" aria-hidden="true">{c}</span>)}</h1>
      <p className="sd-lead" data-rv>Type keywords while you listen. Press finish and they become notes with headings, an index and three levels of priority.</p>
      <div className="sd-grid">
        <section data-tilt className="sd-tile w2" data-rv>
          <p className="sd-label"><i />Subjects</p>
          <div className="sd-chips">
            {per.map((p) => (
              <button key={p.s} className="sd-chip" onClick={() => { const l = built.find((x) => x.subject === p.s); if (l) onOpen(l.id, "notes"); else onGo("capture"); }}>
                {p.s} <b>{p.n ? `${p.n} · ★${p.lv1}` : "none yet"}</b>
              </button>
            ))}
          </div>
          <p className="sd-sm" style={{ marginTop: 18 }}>{built.length} lecture{built.length === 1 ? "" : "s"} built · {lines.length} note lines · {lines.filter((x) => x.pri === 1).length} must-know</p>
        </section>
        <section data-tilt className="sd-tile" data-rv>
          <p className="sd-label"><i />Capture</p>
          <p className="sd-big">New</p>
          <p className="sd-sm" style={{ margin: "10px 0 22px" }}>Keywords with timestamps, then notes when you press finish.</p>
          <button className="sd-cta" onClick={() => onGo("capture")}>Start a lecture</button>
        </section>
        <section data-tilt className="sd-tile" data-rv>
          <p className="sd-label"><i />Coverage</p>
          <svg className="sd-ring" width="150" height="150" viewBox="0 0 200 200" aria-hidden="true">
            {Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2 - Math.PI / 2, r2 = i % 5 ? 96 : 99; return <line key={i} x1={100 + Math.cos(a) * 86} y1={100 + Math.sin(a) * 86} x2={100 + Math.cos(a) * r2} y2={100 + Math.sin(a) * r2} stroke={i < lit ? "#2b36ff" : "rgba(20,20,22,.16)"} strokeWidth={i % 5 ? 1.4 : 2} strokeLinecap="round" />; })}
            <text x="100" y="112" textAnchor="middle" fontSize="42" fontWeight="300" letterSpacing="-1.5" fill="#141416">{covered}/{SUBJECTS.length}</text>
          </svg>
          <p className="sd-sm" style={{ textAlign: "center" }}>subjects with notes</p>
        </section>
        <section data-tilt className="sd-tile w2" data-rv>
          <p className="sd-label"><i />Recent lectures</p>
          <ul className="sd-rows">
            {lectures.filter((l) => l.status === "built").slice(0, 6).map((l, i) => (
              <li key={l.id}><button className={`sd-row ${i === 0 ? "first" : ""}`} onClick={() => onOpen(l.id, "notes")}>
                <span className="t">{l.date.slice(5)}</span><span className="m" /><span style={{ minWidth: 0 }}><b>{l.title}</b><small>{l.subject}{l.sample ? " · sample" : ""} · {l.sections.reduce((a, s) => a + s.lines.length, 0)} lines</small></span>
              </button></li>
            ))}
          </ul>
          <p className="sd-sm" style={{ marginTop: 16 }}>Exam sheets and a revision schedule come from any built lecture.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}><button className="sd-ghost" onClick={() => onGo("exam")}>Open exam sheets</button><button className="sd-ghost" onClick={() => onGo("cards")}>Revise with cards</button></div>
        </section>
        <section data-tilt className="sd-tile" data-rv>
          <p className="sd-label"><i />Lecture stack</p>
          <Stack lectures={lectures} onOpen={(id) => onOpen(id, "notes")} />
        </section>
        <section data-tilt className="sd-tile" data-rv>
          <p className="sd-label"><i />Due today</p>
          <p className="sd-big" data-count={due}>{due}</p>
          <p className="sd-sm" style={{ margin: "10px 0 22px" }}>{allCards.length ? `of ${allCards.length} must-know cards` : "Cards appear once a lecture is built."}</p>
          <button className="sd-cta" disabled={!due} onClick={() => onGo("cards")}>Revise now</button>
        </section>
        <section data-tilt className="sd-tile w2" data-rv>
          <p className="sd-label"><i />Your notes in 3D</p>
          <Orbit lectures={built} />
        </section>
        <section data-tilt className="sd-tile w2" data-rv>
          <p className="sd-label"><i />Subjects in 3D</p>
          <Prism lectures={lectures} onPick={onSubject} />
        </section>
        <section data-tilt className="sd-tile" data-rv>
          <p className="sd-label"><i />Priority key</p>
          <div className="sd-legend">
            {([1, 2, 3] as const).map((n) => <div key={n} className={`p${n}`}><span className={`mk${n}`}>{LEVELS[n].mark}</span><b>{LEVELS[n].name}<small>{LEVELS[n].hint}</small></b></div>)}
          </div>
        </section>
        <section data-tilt className="sd-tile" data-rv>
          <p className="sd-label"><i />Paste a message</p>
          <p className="sd-sm" style={{ margin: "4px 0 18px" }}>A college or WhatsApp message with deadlines becomes Kronos entries you confirm.</p>
          <button className="sd-cta" onClick={onPaste}>Paste a message</button>
        </section>
        <section data-tilt className="sd-tile w2" data-rv>
          <p className="sd-label"><i />Sent to Kronos</p>
          {sent.length ? <ul className="sd-rows">{sent.slice(0, 4).map((s) => <li key={s.id} className="sd-row"><span className="t">{s.date.slice(5)}</span><span style={{ minWidth: 0 }}><b>{s.title}</b><small>{s.subject}</small></span></li>)}</ul>
            : <p className="sd-sm">Nothing yet. Make a revision schedule in Exam sheets and confirm it.</p>}
          <p className="sd-sm" style={{ marginTop: 12 }}>Origins in notes: {Object.values(ORIGIN_LABEL).join(", ")}.</p>
        </section>
      </div>
    </>
  );
}
