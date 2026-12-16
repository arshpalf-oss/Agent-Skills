import { useEffect, useMemo, useState } from "react";
import { sfx } from "../../lib/audio";
import { LEVELS, SUBJECTS, addDays, isoOf, type Lecture } from "./studyData";
import { patchStudy, useStudy } from "./studyStore";

type C = { id: string; front: string; back: string; lec: string; sec: string; pri: 1 | 2; cloze: boolean };
const INTERVAL = [0, 1, 3, 7, 14, 30];

/** Make a card from a line: "Term: explanation" becomes question and answer; otherwise the longest word is blanked (cloze). */
export function cardsOf(l: Lecture, upTo: 1 | 2): C[] {
  const out: C[] = [];
  for (const s of l.sections) for (const x of s.lines) {
    if (x.pri !== 1 && !(upTo === 2 && x.pri === 2)) continue;
    const m = x.text.match(/^(.{3,70}?):\s+(.{8,})$/);
    if (m) { out.push({ id: x.id, front: `What is meant by "${m[1]}"?`, back: m[2], lec: l.id, sec: s.heading, pri: x.pri, cloze: false }); continue; }
    const words = x.text.split(/\s+/); let bi = -1, bl = 5;
    words.forEach((w, i) => { const c = w.replace(/[^\p{L}\p{N}]/gu, ""); if (c.length > bl) { bl = c.length; bi = i; } });
    if (bi < 0) { out.push({ id: x.id, front: `Recall: ${s.heading}`, back: x.text, lec: l.id, sec: s.heading, pri: x.pri, cloze: false }); continue; }
    const hidden = words.map((w, i) => (i === bi ? w.replace(/[\p{L}\p{N}]+/gu, "_____") : w)).join(" ");
    out.push({ id: x.id, front: hidden, back: x.text, lec: l.id, sec: s.heading, pri: x.pri, cloze: true });
  }
  return out;
}

/** Flip-card revision with a simple spaced-repetition schedule (boxes of 0, 1, 3, 7, 14 and 30 days). */
export function Cards() {
  const [st] = useStudy();
  const today = isoOf(new Date());
  const built = st.lectures.filter((l) => l.status === "built");
  const [subj, setSubj] = useState("all");
  const [lvl, setLvl] = useState<1 | 2>(1);
  const [flip, setFlip] = useState(false);
  const [i, setI] = useState(0);
  const all = useMemo(() => built.filter((l) => subj === "all" || l.subject === subj).flatMap((l) => cardsOf(l, lvl)), [built, subj, lvl]);
  const due = useMemo(() => all.filter((c) => !st.cards[c.id] || st.cards[c.id].due <= today), [all, st.cards, today]);
  const c = due[Math.min(i, Math.max(0, due.length - 1))];
  const learned = all.filter((x) => (st.cards[x.id]?.box ?? 0) >= 3).length;
  const rate = (g: 0 | 1 | 2) => {
    if (!c) return;
    const box = g === 0 ? 0 : Math.min(5, (st.cards[c.id]?.box ?? 0) + (g === 2 ? 2 : 1));
    sfx.sMark(g === 0 ? 3 : g === 1 ? 2 : 1);
    patchStudy((s) => ({ cards: { ...s.cards, [c.id]: { box, due: addDays(today, INTERVAL[box]) } } }));
    setFlip(false);
    if (g === 0) setI((n) => (due.length > 1 ? (n + 1) % due.length : 0)); // "Again" stays in today's queue, moved on
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select")) return;
      if (e.key === " ") { e.preventDefault(); sfx.sFlip(); setFlip((f) => !f); }
      else if (flip && e.key === "1") rate(0); else if (flip && e.key === "2") rate(1); else if (flip && e.key === "3") rate(2);
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const lecTitle = c ? built.find((l) => l.id === c.lec)?.title : "";
  return (
    <>
      <div className="sd-nbar">
        <select value={subj} onChange={(e) => { setSubj(e.target.value); setI(0); }} aria-label="Subject" className="sd-ghost"><option value="all">All subjects</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
        <div className="sd-seg"><button className={lvl === 1 ? "on" : ""} onClick={() => { setLvl(1); setI(0); }}>★ only</button><button className={lvl === 2 ? "on" : ""} onClick={() => { setLvl(2); setI(0); }}>★ and ●</button></div>
        <span className="sd-sm">{due.length} due · {all.length} cards · {learned} learned</span>
      </div>
      {c ? (
        <div className="sd-deck">
          <div className="sd-deck-bg b2" /><div className="sd-deck-bg b1" />
          <button key={c.id} className={`sd-flip ${flip ? "on" : ""}`} onClick={() => { sfx.sFlip(); setFlip(!flip); }} aria-label={flip ? "Show question" : "Show answer"}>
            <span className="face f"><em>{c.sec} · {lecTitle}</em><i className={`mk${c.pri}`}>{LEVELS[c.pri].mark}</i><b>{c.front}</b><small>{c.cloze ? "Fill in the blank" : "Question"} · press Space to flip</small></span>
            <span className="face b"><em>Answer</em><b>{c.back}</b></span>
          </button>
          <div className={`sd-rate ${flip ? "show" : ""}`}>
            <button onClick={() => rate(0)}>Again<small>today · 1</small></button>
            <button onClick={() => rate(1)}>Good<small>{INTERVAL[Math.min(5, (st.cards[c.id]?.box ?? 0) + 1)]} d · 2</small></button>
            <button onClick={() => rate(2)}>Easy<small>{INTERVAL[Math.min(5, (st.cards[c.id]?.box ?? 0) + 2)]} d · 3</small></button>
          </div>
        </div>
      ) : (
        <div className="sd-tile"><p className="sd-label"><i />Cards</p>{all.length > 0 && <svg className="sd-burst" width="120" height="120" viewBox="0 0 200 200" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2 - Math.PI / 2; return <line key={i} style={{ animationDelay: `${i * 18}ms` }} x1={100 + Math.cos(a) * 80} y1={100 + Math.sin(a) * 80} x2={100 + Math.cos(a) * 96} y2={100 + Math.sin(a) * 96} />; })}</svg>}
          <p className="sd-big">{all.length ? "All done" : "No cards"}</p><p className="sd-sm" style={{ marginTop: 10 }}>{all.length ? "Nothing is due. Cards come back on their schedule; Again brings one back today." : "Cards are made from your ★ lines. Build a lecture first."}</p></div>
      )}
      <p className="sd-note" style={{ marginTop: 16, textAlign: "center" }}>Cards are made straight from your own lines, no AI. The schedule is a simple box system, not a memory model.</p>
    </>
  );
}
