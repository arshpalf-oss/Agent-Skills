import { useState } from "react";
import { sfx } from "../../lib/audio";
import { seed, todayIso } from "../kronos/data";
import { uid, type Lecture, type Session } from "./studyData";
import { patchStudy } from "./studyStore";

const KEY = "axiom-kronos-v1";
/** Confirm sheet: you edit and tick each session, then they are written into Kronos's local data. */
export function Handoff({ lecture, sessions, onClose, onKronos }: { lecture: Lecture; sessions: Session[]; onClose: () => void; onKronos: () => void }) {
  const [rows, setRows] = useState(sessions.map((s) => ({ ...s, on: true })));
  const [done, setDone] = useState<number | null>(null);
  const up = (id: string, p: object) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const n = rows.filter((r) => r.on && r.title.trim() && r.date).length;
  const send = () => {
    const today = todayIso();
    let base: unknown[] = seed(today);
    try { const raw = localStorage.getItem(KEY); if (raw) { const j = JSON.parse(raw); if (j && j.day === today && Array.isArray(j.tasks)) base = j.tasks; } } catch { /* use seed */ }
    const chosen = rows.filter((r) => r.on && r.title.trim() && r.date);
    const tasks = chosen.map((r) => ({ id: "st-" + uid(), title: r.title.trim(), subject: lecture.subject, kind: r.kind, date: r.date, time: r.time, done: false, remind: true, checklist: [], notes: "", sessions: [], links: [{ tool: "study", label: lecture.title }] }));
    try { localStorage.setItem(KEY, JSON.stringify({ day: today, tasks: [...base, ...tasks] })); } catch { return; }
    patchStudy((s) => ({ sent: [...chosen.map((r) => ({ id: uid(), title: r.title.trim(), date: r.date, time: r.time, kind: r.kind, subject: lecture.subject, at: new Date().toISOString() })), ...s.sent] }));
    sfx.sDone(); setDone(tasks.length);
  };
  return (
    <div className="sd-modal" onClick={onClose} role="dialog" aria-modal="true" aria-label="Send to Kronos">
      <div className="sd-sheet" onClick={(e) => e.stopPropagation()}>
        {done === null ? (<>
          <h3>Send to Kronos</h3>
          <p className="sd-sm" style={{ marginBottom: 14 }}>Check each date and time. Untick anything you do not want. Reminders only fire inside the app.</p>
          {rows.map((r) => (
            <div key={r.id} className={`sd-send ${r.on ? "" : "off"}`}>
              <input type="checkbox" checked={r.on} onChange={(e) => up(r.id, { on: e.target.checked })} aria-label="Include" />
              <input type="text" value={r.title} onChange={(e) => up(r.id, { title: e.target.value })} aria-label="Title" />
              <input type="date" value={r.date} onChange={(e) => up(r.id, { date: e.target.value })} aria-label="Date" />
              <input type="time" value={r.time} onChange={(e) => up(r.id, { time: e.target.value })} aria-label="Time" />
            </div>
          ))}
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button className="sd-cta acc" disabled={!n} onClick={send}>Add {n} to Kronos</button>
            <button className="sd-ghost" onClick={onClose}>Cancel</button>
          </div>
        </>) : (<>
          <h3>Sent</h3>
          <p className="sd-sm" style={{ margin: "8px 0 18px" }}>{done} item{done === 1 ? "" : "s"} written to Kronos on this device. Open Kronos, Month or Plan to see them.</p>
          <div style={{ display: "flex", gap: 10 }}><button className="sd-cta acc" onClick={onKronos}>Open Kronos</button><button className="sd-ghost" onClick={onClose}>Close</button></div>
        </>)}
      </div>
    </div>
  );
}
