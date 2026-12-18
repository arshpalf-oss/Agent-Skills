import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { SUBJECTS, addDays, iso, uid, type Kind, type Task } from "./data";
import { aiReady, aiTasks, useAI, type AITask } from "../../lib/ai";

type Draft = { title: string; subject: string; kind: Kind; date: string; time: string };
type Props = { today: string; defaultDate: string; onAdd: (t: Task) => void; onClose: () => void };
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DOW = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** Pattern matching only (no AI): finds a date, a time, a kind and a subject in pasted text. */
export function extract(text: string, today: string): Partial<Draft> & { found: string[] } {
  const s = text.toLowerCase();
  const out: Partial<Draft> & { found: string[] } = { found: [] };
  const base = new Date(today + "T00:00:00");
  let m: RegExpMatchArray | null;
  if (/\btomorrow\b/.test(s)) { out.date = addDays(today, 1); out.found.push("date: tomorrow"); }
  else if (/\btoday\b/.test(s)) { out.date = today; out.found.push("date: today"); }
  else if ((m = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?[\s\-/]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/))) {
    const d = new Date(base.getFullYear(), MON.indexOf(m[2]), Number(m[1])); if (d < base) d.setFullYear(d.getFullYear() + 1);
    out.date = iso(d); out.found.push(`date: ${m[0]}`);
  } else if ((m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})/))) {
    const d = new Date(base.getFullYear(), MON.indexOf(m[1]), Number(m[2])); if (d < base) d.setFullYear(d.getFullYear() + 1);
    out.date = iso(d); out.found.push(`date: ${m[0]}`);
  } else if ((m = s.match(/\b(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?\b/))) {
    const d = new Date(m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : base.getFullYear(), Number(m[2]) - 1, Number(m[1]));
    if (!isNaN(+d)) { if (!m[3] && d < base) d.setFullYear(d.getFullYear() + 1); out.date = iso(d); out.found.push(`date: ${m[0]} read as day/month`); }
  } else if ((m = s.match(/\b(?:on |this |next )?(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/))) {
    const d = new Date(base); const diff = (DOW.indexOf(m[1]) - d.getDay() + 7) % 7 || 7; d.setDate(d.getDate() + diff);
    out.date = iso(d); out.found.push(`date: ${m[0].trim()}`);
  }
  if ((m = s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/))) {
    let h = Number(m[1]) % 12; if (m[3] === "pm") h += 12;
    out.time = `${String(h).padStart(2, "0")}:${m[2] ?? "00"}`; out.found.push(`time: ${m[0]}`);
  } else if ((m = s.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/))) { out.time = `${m[1].padStart(2, "0")}:${m[2]}`; out.found.push(`time: ${m[0]}`); }
  if (/\b(exam|test|mid-?term|viva|quiz)\b/.test(s)) { out.kind = "exam"; out.found.push("kind: exam"); }
  else if (/\b(assignment|submit|submission|project|report|case study|presentation|deadline)\b/.test(s)) { out.kind = "assignment"; out.found.push("kind: assignment"); }
  else if (/\b(lecture|class|session)\b/.test(s)) { out.kind = "lecture"; out.found.push("kind: lecture"); }
  const subj = SUBJECTS.find((x) => s.includes(x.toLowerCase())) ?? (/\b(ob|org behaviour|organizational)\b/.test(s) ? "Organisational Behaviour" : /\bfinance\b/.test(s) ? "Corporate Finance" : /\b(law|legal)\b/.test(s) ? "Business Law" : /\b(stats|statistics)\b/.test(s) ? "Statistics" : undefined);
  if (subj) { out.subject = subj; out.found.push(`subject: ${subj}`); }
  const first = text.split(/[\n.]/).map((x) => x.trim()).find((x) => x.length > 6);
  if (first) out.title = first.slice(0, 80);
  return out;
}

const SAMPLE_MSG = "Dear students, the Marketing case study report is due on 18 Dec by 5 pm. Late submissions will not be accepted.";
const SAMPLE_FILE: Draft = { title: "Business Law mid-term exam", subject: "Business Law", kind: "exam", date: "", time: "10:00" };

export function AddDeadline({ today, defaultDate, onAdd, onClose }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"type" | "paste" | "upload">("type");
  const [d, setD] = useState<Draft>({ title: "", subject: SUBJECTS[0], kind: "assignment", date: defaultDate, time: "" });
  const [msg, setMsg] = useState("");
  const [found, setFound] = useState<string[] | null>(null);
  const [note, setNote] = useState("");
  const [file, setFile] = useState("");
  const aiS = useAI(); const aiOn = aiReady("kronos", aiS); const [aiBusy, setAiBusy] = useState(false); const [aiList, setAiList] = useState<AITask[] | null>(null); const [aiErr, setAiErr] = useState("");
  const mk = (t: AITask): Task => ({ id: uid(), title: t.title.trim(), subject: t.subject || SUBJECTS[0], kind: t.kind, date: t.date!, time: t.time || undefined, done: false, remind: t.kind !== "lecture", checklist: [], notes: "", sessions: [], links: [] });
  const runAi = async () => {
    setAiBusy(true); setAiErr(""); setAiList(null);
    try {
      const r = await aiTasks(msg, today, SUBJECTS); setAiBusy(false);
      if (!r.tasks.length) { setAiErr("The model found no tasks in that message."); return; }
      if (r.tasks.length === 1) { const t = r.tasks[0]; set({ title: t.title, subject: t.subject || SUBJECTS[0], kind: t.kind, date: t.date ?? "", time: t.time ?? "" }); setFound([`read by ${r.ans.provider} · ${r.ans.model}`]); setNote(t.date ? "Check every field before saving." : "No date was stated. Pick one below."); setTab("type"); sfx.kChime(1.2); }
      else { setAiList(r.tasks); sfx.kChime(1.2); }
    } catch (e) { setAiBusy(false); setAiErr(`AI failed: ${(e as Error).message.slice(0, 200)}. The Extract button uses plain pattern matching instead.`); }
  };

  useEffect(() => {
    gsap.fromTo(".kr-sheet", { y: 70, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: "back.out(1.3)" });
    gsap.fromTo(".kr-scrim", { opacity: 0 }, { opacity: 1, duration: 0.3 });
    sfx.kWind(4);
  }, []);

  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const run = () => {
    const r = extract(msg, today);
    const { found: f, ...rest } = r;
    setFound(f);
    setNote(f.length === 0 ? "Nothing recognised. Fill the form below by hand." : r.date ? "" : "No date found. Pick one below.");
    set({ ...rest, date: rest.date ?? "" });
    setTab("type");
    sfx.kChime(1.2);
  };
  const onFile = (f?: File) => {
    if (!f) return;
    setFile(f.name);
    // no real OCR here: a fixed sample stands in so the flow can be judged
    setFound(["sample extraction: no text was read from the file"]);
    setNote("Sample extraction. A real build would read the file; check every field.");
    set({ ...SAMPLE_FILE, date: addDays(today, 8) });
    setTab("type"); sfx.kChime(1);
  };
  const ok = d.title.trim() && d.date;
  const save = () => {
    if (!ok) return;
    onAdd({ id: uid(), title: d.title.trim(), subject: d.subject, kind: d.kind, date: d.date, time: d.time || undefined, done: false, remind: d.kind !== "lecture", checklist: [], notes: "", sessions: [], links: [] });
    sfx.kClunk(true); sfx.kChime(0.8); onClose();
  };

  return (
    <div className="kr-modal" ref={root} role="dialog" aria-modal="true" aria-label="Add a deadline">
      <div className="kr-scrim" onClick={onClose} />
      <div className="kr-sheet">
        <button className="kr-x" onClick={onClose} aria-label="Close">×</button>
        <p className="kr-eyebrow">New</p>
        <h2>Add a deadline</h2>
        <div className="kr-tabs" role="tablist">
          {([["type", "Type it"], ["paste", "Paste a message"], ["upload", "Upload"]] as const).map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => { setTab(id); sfx.paper(false); }}>{l}</button>)}
        </div>
        {tab === "paste" && (
          <div className="kr-pane">
            <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Paste the college or WhatsApp message" aria-label="Message" />
            <p className="kr-fine">Extract uses plain pattern matching, so it will miss odd wording.{aiOn ? " Extract with AI reads the whole message and can find several tasks, but check what it returns." : " Add an AI key in AI channels for a smarter read."}</p>
            <div className="kr-row2"><button className="kr-btn ghost" onClick={() => setMsg(SAMPLE_MSG)}>Use a sample message</button><button className="kr-btn brass" disabled={!msg.trim()} onClick={run}>Extract</button>{aiOn && <button className="kr-btn brass" disabled={!msg.trim() || aiBusy} onClick={() => void runAi()}>{aiBusy ? "Reading…" : "Extract with AI"}</button>}</div>
            {aiErr && <p className="kr-fine" role="alert">{aiErr}</p>}
            {aiList && <div className="kr-found" style={{ flexDirection: "column", alignItems: "stretch" }}><b>{aiList.length} tasks found. Check them before adding.</b>{aiList.map((t, i) => <span key={i}>{t.title} · {t.date ?? "no date"}{t.time ? ` ${t.time}` : ""} · {t.kind}{t.subject ? ` · ${t.subject}` : ""}</span>)}<button className="kr-btn brass wide" disabled={!aiList.some((t) => t.date)} onClick={() => { aiList.filter((t) => t.date).forEach((t) => onAdd(mk(t))); sfx.kClunk(true); onClose(); }}>Add {aiList.filter((t) => t.date).length} with dates{aiList.some((t) => !t.date) ? " (undated ones are skipped)" : ""}</button></div>}
          </div>
        )}
        {tab === "upload" && (
          <div className="kr-pane">
            <label className="kr-drop">
              <input type="file" accept="image/*,application/pdf" onChange={(e) => onFile(e.target.files?.[0])} />
              <b>{file || "Choose a photo or PDF"}</b><span>Notice board photo, timetable PDF</span>
            </label>
            <p className="kr-fine">Demo only: the file is not read. A fixed sample result is filled in so you can judge the flow.</p>
          </div>
        )}
        {tab === "type" && (
          <div className="kr-pane">
            {found && <div className="kr-found"><b>Found</b>{found.length ? found.map((f) => <span key={f}>{f}</span>) : <span>nothing</span>}{note && <em>{note}</em>}</div>}
            <label>Title<input value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder="What is due?" /></label>
            <div className="kr-row2">
              <label>Subject<select value={d.subject} onChange={(e) => set({ subject: e.target.value })}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label>Kind<select value={d.kind} onChange={(e) => set({ kind: e.target.value as Kind })}><option value="assignment">Assignment</option><option value="exam">Exam</option><option value="lecture">Lecture</option><option value="personal">Personal</option></select></label>
            </div>
            <div className="kr-row2">
              <label>Date<input type="date" value={d.date} onChange={(e) => set({ date: e.target.value })} /></label>
              <label>Time<input type="time" value={d.time} onChange={(e) => set({ time: e.target.value })} /></label>
            </div>
            <button className="kr-btn brass wide" disabled={!ok} onClick={save}>Save deadline</button>
          </div>
        )}
      </div>
    </div>
  );
}
