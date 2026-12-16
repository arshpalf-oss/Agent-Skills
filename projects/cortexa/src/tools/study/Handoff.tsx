import { useEffect, useMemo, useState } from "react";
import { sfx } from "../../lib/audio";
import { seed, todayIso } from "../kronos/data";
import { addBundle } from "../kronos/notesStore";
import { LEVELS, addDays, isoOf, schedule, uid, type Lecture, type Session } from "./studyData";
import { patchStudy, useStudy } from "./studyStore";

const KEY = "axiom-kronos-v1";
const PAGE = 880;
/** Append tasks to Kronos's local data, keeping what is there (or the sample set on a new day). Returns false if storage is blocked. */
export function writeKronos(tasks: unknown[]): boolean {
  const todayK = todayIso();
  let base: unknown[] = seed(todayK);
  try { const raw = localStorage.getItem(KEY); if (raw) { const j = JSON.parse(raw); if (j && j.day === todayK && Array.isArray(j.tasks)) base = j.tasks; } } catch { /* use seed */ }
  try { localStorage.setItem(KEY, JSON.stringify({ day: todayK, tasks: [...base, ...tasks] })); return true; } catch { return false; }
}
const longDate = (d: string) => new Date(d + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** Split text into pages of about PAGE characters, breaking between lines. */
function chunk(lines: string[]): string[] {
  const out: string[] = []; let cur = "";
  for (const ln of lines) { if (cur && (cur + "\n" + ln).length > PAGE) { out.push(cur); cur = ln; } else cur = cur ? cur + "\n" + ln : ln; }
  if (cur) out.push(cur);
  return out;
}
const fmt = (p: number, text: string, src?: string) => `${p === 0 ? "·" : LEVELS[p as 1 | 2 | 3].mark} ${text.trim()}${src ? ` (web: ${src})` : ""}`;

/** Build the notebook pages for one lecture: a contents page, then each section on its own page(s), all with page numbers. */
export function lecturePages(l: Lecture, start: number) {
  const body = l.sections.map((s) => ({ s, pages: chunk(s.lines.map((x) => fmt(x.pri, x.text, x.origin === "web" ? x.src : undefined))) }));
  let n = start + 1; // page after the contents page (0-based index)
  const toc = body.map((b, i) => { const at = n; n += Math.max(1, b.pages.length); return `${i + 1}. ${b.s.heading}  ·  p.${at + 1}`; });
  const contents = `${l.subject}: ${l.title}\nStudy notes · ${longDate(l.date)}\n\nContents\n${toc.join("\n")}\n\n★ must-know  ● important  ○ good to know`;
  const out: { text: string; link?: string }[] = [{ text: contents, link: `${l.title} · contents` }];
  body.forEach((b, i) => {
    const ps = b.pages.length ? b.pages : [""];
    ps.forEach((t, j) => out.push({ text: `${i + 1}. ${b.s.heading}${ps.length > 1 ? ` (${j + 1}/${ps.length})` : ""}\n\n${t}`, link: j === 0 ? `${l.title} · ${b.s.heading}` : undefined }));
  });
  return out;
}

/** One confirm sheet: notebook pages with contents, day links, a lecture task with a must-know checklist, and revision sessions. */
export function Handoff({ lecture, onClose, onKronos }: { lecture: Lecture; onClose: () => void; onKronos: () => void }) {
  const [st] = useStudy();
  const today = isoOf(new Date());
  const prior = st.bundles[lecture.id];
  const [nb, setNb] = useState(!prior), [lk, setLk] = useState(true), [lt, setLt] = useState(true), [rs, setRs] = useState(true);
  const [exam, setExam] = useState(addDays(today, 10));
  const plan = useMemo(() => (exam > today ? schedule(lecture, exam, today) : []), [lecture, exam, today]);
  const [rows, setRows] = useState<(Session & { on: boolean })[]>([]);
  useEffect(() => setRows(plan.map((s) => ({ ...s, on: true }))), [plan]);
  const [done, setDone] = useState<string[] | null>(null);
  const up = (id: string, p: object) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const pages = useMemo(() => lecturePages(lecture, 0), [lecture]);
  const chosen = rows.filter((r) => r.on && r.title.trim() && r.date);
  const total = (nb ? 1 : 0) + (lt ? 1 : 0) + (rs ? chosen.length : 0);

  const send = () => {
    const out: string[] = []; const todayK = todayIso(); let page = -1;
    if (nb) {
      page = addBundle(lecture.date, (s) => lecturePages(lecture, s).map((q) => (lk ? q : { text: q.text })));
      out.push(`Notebook: ${pages.length + (pages.length % 2)} pages from page ${page + 1}, contents first${lk ? `, linked to ${longDate(lecture.date)}` : ""}`);
    }
    const tasks: unknown[] = [];
    const pg = page >= 0 ? page : st.bundles[lecture.id]?.page;
    if (lt) {
      const must = lecture.sections.flatMap((s) => s.lines).filter((x) => x.pri === 1).slice(0, 8);
      tasks.push({ id: "st-" + uid(), title: `${lecture.subject}: ${lecture.title}`, subject: lecture.subject, kind: "lecture", date: lecture.date, done: lecture.date < todayK, remind: false, checklist: must.map((x) => ({ id: uid(), t: x.text.slice(0, 90), done: false })), notes: `Study notes${pg !== undefined && pg >= 0 ? ` in the Notebook from page ${pg + 1}` : ""}. Checklist is your must-know lines.`, sessions: [], links: [{ tool: "study", label: lecture.title }] });
      out.push(`Lecture entry on ${longDate(lecture.date)} with ${must.length} must-know checklist items`);
    }
    if (rs) { chosen.forEach((r) => tasks.push({ id: "st-" + uid(), title: r.title.trim(), subject: lecture.subject, kind: r.kind, date: r.date, time: r.time, done: false, remind: true, checklist: [], notes: "", sessions: [], links: [{ tool: "study", label: lecture.title }] })); out.push(`${chosen.length} revision session${chosen.length === 1 ? "" : "s"}`); }
    if (tasks.length && !writeKronos(tasks)) return;
    patchStudy((s) => ({
      bundles: page >= 0 ? { ...s.bundles, [lecture.id]: { at: new Date().toISOString(), page } } : s.bundles,
      sent: [...(nb ? [{ id: uid(), title: `Notebook: ${lecture.title}`, date: lecture.date, time: "", kind: "lecture" as const, subject: lecture.subject, at: new Date().toISOString() }] : []), ...chosen.filter(() => rs).map((r) => ({ id: uid(), title: r.title.trim(), date: r.date, time: r.time, kind: r.kind, subject: lecture.subject, at: new Date().toISOString() })), ...s.sent],
    }));
    sfx.sDone(); setDone(out);
  };
  const Opt = ({ on, set, t, d }: { on: boolean; set: (v: boolean) => void; t: string; d: string }) => (
    <label className={`sd-opt ${on ? "on" : ""}`}><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} /><span><b>{t}</b><small>{d}</small></span></label>
  );
  return (
    <div className="sd-modal" onClick={onClose} role="dialog" aria-modal="true" aria-label="Send to Kronos">
      <div className="sd-sheet" onClick={(e) => e.stopPropagation()}>
        {done === null ? (<>
          <h3>Send to Kronos</h3>
          <p className="sd-sm" style={{ marginBottom: 14 }}>{lecture.subject}: {lecture.title}. Pick what to send. Nothing is written until you press the button.</p>
          {prior && <p className="sd-note warn">This lecture's notebook pages were already sent on {longDate(prior.at.slice(0, 10))}. Sending them again adds a second copy.</p>}
          <Opt on={nb} set={setNb} t="Notebook pages" d={`A contents page plus ${lecture.sections.length} section${lecture.sections.length === 1 ? "" : "s"}, ${pages.length + (pages.length % 2)} pages in all, with page numbers`} />
          <Opt on={lk} set={setLk} t="Link pages to the lecture day" d={`Each section opens from ${longDate(lecture.date)} in Kronos Day`} />
          <Opt on={lt} set={setLt} t="Lecture entry with a must-know checklist" d="One task on the lecture date; its checklist is your ★ lines" />
          <Opt on={rs} set={setRs} t="Revision sessions" d="Spread before your exam date, with reminders inside Kronos" />
          {rs && <>
            <label className="sd-field" style={{ maxWidth: 220, margin: "12px 0" }}>Exam date<input type="date" value={exam} onChange={(e) => setExam(e.target.value)} /></label>
            {exam <= today && <p className="sd-note warn">Pick an exam date after today, or untick revision sessions.</p>}
            {rows.map((r) => (
              <div key={r.id} className={`sd-send ${r.on ? "" : "off"}`}>
                <input type="checkbox" checked={r.on} onChange={(e) => up(r.id, { on: e.target.checked })} aria-label="Include" />
                <input type="text" value={r.title} onChange={(e) => up(r.id, { title: e.target.value })} aria-label="Title" />
                <input type="date" value={r.date} onChange={(e) => up(r.id, { date: e.target.value })} aria-label="Date" />
                <input type="time" value={r.time} onChange={(e) => up(r.id, { time: e.target.value })} aria-label="Time" />
              </div>
            ))}
          </>}
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button className="sd-cta acc" disabled={!total} onClick={send}>Send {total} item{total === 1 ? "" : "s"} to Kronos</button>
            <button className="sd-ghost" onClick={onClose}>Cancel</button>
          </div>
        </>) : (<>
          <h3>Sent</h3>
          <ul className="sd-done">{done.map((d) => <li key={d}>{d}</li>)}</ul>
          <p className="sd-sm" style={{ margin: "8px 0 18px" }}>Written to Kronos on this device. Notebook pages are under Notes; open the lecture day to see the links.</p>
          <div style={{ display: "flex", gap: 10 }}><button className="sd-cta acc" onClick={onKronos}>Open Kronos</button><button className="sd-ghost" onClick={onClose}>Close</button></div>
        </>)}
      </div>
    </div>
  );
}
