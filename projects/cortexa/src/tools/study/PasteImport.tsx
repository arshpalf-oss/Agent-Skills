import { useState } from "react";
import { sfx } from "../../lib/audio";
import { extract } from "../kronos/AddDeadline";
import { SUBJECTS, todayIso } from "../kronos/data";
import { uid } from "./studyData";
import { writeKronos } from "./Handoff";
import { patchStudy } from "./studyStore";

type Row = { id: string; on: boolean; text: string; title: string; subject: string; kind: "assignment" | "exam" | "lecture"; date: string; time: string; found: string[] };
const SAMPLE = "Dear students,\nMarketing case study report is due on 18 Dec by 5 pm.\n\nCorporate Finance mid-term exam on 22 Dec at 10 am.\n\nBusiness Law guest lecture next Friday 3 pm.\n\nPlease carry your ID cards.";

/** Paste a college or WhatsApp message; each paragraph becomes a draft you confirm. Pattern matching only, no AI. */
export function PasteImport({ onClose, onKronos }: { onClose: () => void; onKronos: () => void }) {
  const today = todayIso();
  const [msg, setMsg] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [n, setN] = useState<number | null>(null);
  const scan = () => {
    const parts = msg.split(/\n+/).map((x) => x.trim()).filter((x) => x.length > 5);
    const out: Row[] = parts.map((t) => { const e = extract(t, today); return { id: uid(), on: !!e.date, text: t, title: e.title ?? t.slice(0, 60), subject: e.subject ?? SUBJECTS[0], kind: (e.kind ?? "assignment") as Row["kind"], date: e.date ?? "", time: e.time ?? "", found: e.found }; })
      .filter((r) => r.found.length > 0);
    setRows(out); sfx.sPage();
  };
  const up = (id: string, p: Partial<Row>) => setRows((r) => r!.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const ok = (rows ?? []).filter((r) => r.on && r.date && r.title.trim());
  const send = () => {
    const tasks = ok.map((r) => ({ id: "st-" + uid(), title: r.title.trim(), subject: r.subject, kind: r.kind, date: r.date, time: r.time || undefined, done: false, remind: r.kind !== "lecture", checklist: [], notes: `From a pasted message: ${r.text.slice(0, 200)}`, sessions: [], links: [{ tool: "study", label: "Pasted message" }] }));
    if (!writeKronos(tasks)) return;
    patchStudy((s) => ({ sent: [...ok.map((r) => ({ id: uid(), title: r.title.trim(), date: r.date, time: r.time, kind: r.kind, subject: r.subject, at: new Date().toISOString() })), ...s.sent] }));
    sfx.sDone(); setN(tasks.length);
  };
  return (
    <div className="sd-modal" onClick={onClose} role="dialog" aria-modal="true" aria-label="Paste a message">
      <div className="sd-sheet" onClick={(e) => e.stopPropagation()}>
        {n !== null ? (<><h3>Added</h3><p className="sd-sm" style={{ margin: "8px 0 18px" }}>{n} item{n === 1 ? "" : "s"} written to Kronos on this device.</p><div style={{ display: "flex", gap: 10 }}><button className="sd-cta acc" onClick={onKronos}>Open Kronos</button><button className="sd-ghost" onClick={onClose}>Close</button></div></>) : rows === null ? (<>
          <h3>Paste a message</h3>
          <p className="sd-sm" style={{ marginBottom: 12 }}>Paste a college or WhatsApp message. Each paragraph with a date becomes a draft you check before it goes to Kronos.</p>
          <textarea className="sd-paste" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Paste here" aria-label="Message" />
          <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
            <button className="sd-cta acc" disabled={msg.trim().length < 6} onClick={scan}>Find deadlines</button>
            <button className="sd-ghost" onClick={() => setMsg(SAMPLE)}>Use a sample message</button>
            <button className="sd-ghost" onClick={onClose}>Cancel</button>
          </div>
          <p className="sd-note" style={{ marginTop: 10 }}>Simple pattern matching, not AI. It can misread dates like 5/6, so every field is yours to fix.</p>
        </>) : (<>
          <h3>{rows.length ? `${rows.length} possible item${rows.length === 1 ? "" : "s"}` : "Nothing found"}</h3>
          {!rows.length && <p className="sd-sm" style={{ margin: "8px 0" }}>No dates, times or deadline words were found in that text.</p>}
          {rows.map((r) => (
            <div key={r.id} className={`sd-prow ${r.on ? "" : "off"}`}>
              <label><input type="checkbox" checked={r.on} onChange={(e) => up(r.id, { on: e.target.checked })} /> <small>found: {r.found.join(", ")}</small></label>
              <input type="text" value={r.title} onChange={(e) => up(r.id, { title: e.target.value })} aria-label="Title" />
              <div className="sd-pgrid">
                <select value={r.subject} onChange={(e) => up(r.id, { subject: e.target.value })} aria-label="Subject">{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
                <select value={r.kind} onChange={(e) => up(r.id, { kind: e.target.value as Row["kind"] })} aria-label="Kind"><option value="assignment">Assignment</option><option value="exam">Exam</option><option value="lecture">Lecture</option></select>
                <input type="date" value={r.date} onChange={(e) => up(r.id, { date: e.target.value, on: !!e.target.value || r.on })} aria-label="Date" />
                <input type="time" value={r.time} onChange={(e) => up(r.id, { time: e.target.value })} aria-label="Time" />
              </div>
              {!r.date && <p className="sd-note warn">No date found. Pick one or leave this unticked; nothing is guessed.</p>}
            </div>
          ))}
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button className="sd-cta acc" disabled={!ok.length} onClick={send}>Add {ok.length} to Kronos</button>
            <button className="sd-ghost" onClick={() => setRows(null)}>Back</button>
          </div>
        </>)}
      </div>
    </div>
  );
}
