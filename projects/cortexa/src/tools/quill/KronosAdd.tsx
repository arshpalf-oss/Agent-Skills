import { useState } from "react";
import { sfx } from "../../lib/audio";
import { SUBJECTS, addDays, todayIso } from "../kronos/data";
import { writeKronos } from "../study/Handoff";
import { uid } from "./quillData";

/** Small sheet: turn a line of text into a Kronos task you confirm. */
export function KronosAdd({ title: t0, date: d0, onClose, onKronos }: { title: string; date?: string; onClose: () => void; onKronos: () => void }) {
  const [title, setTitle] = useState(t0.slice(0, 120)); const [date, setDate] = useState(d0 ?? addDays(todayIso(), 1)); const [time, setTime] = useState(""); const [subject, setSubject] = useState(SUBJECTS[0]); const [done, setDone] = useState(false);
  const go = () => {
    if (!writeKronos([{ id: "ql-" + uid(), title: title.trim(), subject, kind: "personal", date, time: time || undefined, done: false, remind: true, checklist: [], notes: "From Quill.", sessions: [], links: [{ tool: "quill", label: "Quill note" }] }])) return;
    sfx.qBell(); setDone(true);
  };
  return (
    <div className="ql-modal" onClick={onClose} role="dialog" aria-modal="true" aria-label="Add to Kronos">
      <div className="ql-sheet" onClick={(e) => e.stopPropagation()}>
        {done ? (<><h3>Added to Kronos</h3><p className="ql-sm">It is on {date}{time ? ` at ${time}` : ""}, with a reminder inside the app.</p><div className="ql-row"><button className="ql-btn ink" onClick={onKronos}>Open Kronos</button><button className="ql-btn" onClick={onClose}>Close</button></div></>) : (<>
          <h3>Add to Kronos</h3>
          <label className="ql-f">Title<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <div className="ql-grid3"><label className="ql-f">Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label><label className="ql-f">Time<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label><label className="ql-f">Subject<select value={subject} onChange={(e) => setSubject(e.target.value)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></label></div>
          <div className="ql-row"><button className="ql-btn ink" disabled={!title.trim() || !date} onClick={go}>Add</button><button className="ql-btn" onClick={onClose}>Cancel</button></div>
        </>)}
      </div>
    </div>
  );
}
