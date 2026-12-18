import { useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { aiNotes } from "../../lib/ai";
import { SUBJECTS, isoOf, uid, type Lecture } from "./studyData";
import { patchStudy } from "./studyStore";

/** Pasted or uploaded transcript in, structured notes out. Needs an AI channel. Nothing is transcribed from audio here. */
export function AINotes({ onBuilt }: { onBuilt: (id: string) => void }) {
  const [subject, setSubject] = useState(SUBJECTS[0]); const [title, setTitle] = useState(""); const [text, setText] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const ac = useRef<AbortController | null>(null); const file = useRef<HTMLInputElement>(null);
  const read = (f?: File) => { if (!f) return; if (f.size > 600_000) { setErr("That file is over 600 KB. Paste the part you need."); return; } const r = new FileReader(); r.onload = () => { setText(String(r.result ?? "")); setErr(""); }; r.readAsText(f); };
  const build = async () => {
    if (!text.trim() || busy) return; setBusy(true); setErr(""); sfx.sPage(); ac.current = new AbortController();
    try {
      const { notes, ans } = await aiNotes(text, subject, title, ac.current.signal);
      const id = uid(); const l: Lecture = { id, subject, title: title.trim() || notes.title || `${subject} lecture`, date: isoOf(new Date()), keywords: [], slides: [], secs: 0, status: "built", ai: `${ans.provider} · ${ans.model}`, sections: notes.sections.map((s) => ({ id: uid(), heading: s.heading, lines: s.lines.map((x) => ({ id: uid(), text: x.text, pri: x.pri, origin: "ai" as const })) })) };
      patchStudy((s) => ({ lectures: [l, ...s.lectures] })); sfx.sDone(); setText(""); setTitle(""); onBuilt(id);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  return (
    <section className="sd-tile sd-ainotes" data-rv>
      <h3>Notes from a transcript <small>AI</small></h3>
      <p className="sd-note">Paste what was said (or upload a .txt). The model writes the notes and marks each line must-know, important or good to know. It only uses your text, but it can still misread it: check the notes against your lecture.</p>
      <div className="sd-form">
        <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject">{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lecture title (optional)" aria-label="Lecture title" />
      </div>
      <textarea className="sd-ai-ta" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the transcript here. Hinglish is fine." aria-label="Transcript" />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <button className="sd-cta acc" disabled={!text.trim() || busy} onClick={() => void build()}>{busy ? "Writing notes…" : "Build notes with AI"}</button>
        <button className="sd-ghost" onClick={() => file.current?.click()}>Upload .txt</button>
        {busy && <button className="sd-ghost" onClick={() => ac.current?.abort()}>Cancel</button>}
        <span className="sd-sm">{text.trim() ? text.trim().split(/\s+/).length : 0} words{text.length > 24000 ? " · only the first 24,000 characters are sent" : ""}</span>
      </div>
      <input ref={file} type="file" accept=".txt,.md,text/plain" hidden onChange={(e) => { read(e.target.files?.[0]); e.target.value = ""; }} />
      {err && <p className="sd-note" role="alert" style={{ color: "#a8322a" }}>{err}</p>}
    </section>
  );
}
