import { useEffect, useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { extract } from "../kronos/AddDeadline";
import { todayIso } from "../kronos/data";
import { tidyVoice } from "./quillData";
import { aiReady, aiTidyVoice, useAI } from "../../lib/ai";
import { KronosAdd } from "./KronosAdd";
import { patchQuill, saveDoc } from "./quillStore";

type SR = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string } }[] & { length: number } }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
const Ctor = (): (new () => SR) | null => { const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }; return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null; };

/** Live speech to text where the browser has it (Chrome and Edge do), then a rule-based tidy into notes and action lines. */
export function Voice({ onUse, onKronos }: { onUse: () => void; onKronos: () => void }) {
  const [text, setText] = useState(""); const [interim, setInterim] = useState(""); const [on, setOn] = useState(false);
  const [lang, setLang] = useState("en-IN"); const [err, setErr] = useState(""); const [tidy, setTidy] = useState<ReturnType<typeof tidyVoice> | null>(null); const aiS = useAI(); const aiOn = aiReady("quill", aiS); const [aiBusy, setAiBusy] = useState(false);
  const aiTidy = async () => { setAiBusy(true); setErr(""); try { const r = await aiTidyVoice(text); setTidy({ notes: r.out.split(/\n+/).map((x) => x.trim()).filter(Boolean), actions: tidyVoice(r.out).actions, hinglish: [] }); sfx.qBell(); } catch (e) { setErr(`AI failed: ${(e as Error).message.slice(0, 160)}. Use the rule-based tidy instead.`); } setAiBusy(false); };
  const [kr, setKr] = useState<{ title: string; date?: string } | null>(null); const [pulse, setPulse] = useState(0); const [msg, setMsg] = useState("");
  const rec = useRef<SR | null>(null); const supported = !!Ctor();
  useEffect(() => () => { try { rec.current?.stop(); } catch { /* already stopped */ } }, []);
  const start = () => {
    const C = Ctor(); if (!C) return;
    const r = new C(); r.lang = lang; r.continuous = true; r.interimResults = true; setErr("");
    r.onresult = (e) => { let fin = "", tmp = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) fin += x[0].transcript + " "; else tmp += x[0].transcript; } if (fin) setText((t) => (t + " " + fin).trim()); setInterim(tmp); setPulse((p) => p + 1); };
    r.onerror = (e) => { setErr(e.error === "not-allowed" ? "Microphone permission was blocked. Allow it in the browser's site settings." : e.error === "no-speech" ? "No speech was heard." : `Speech recognition stopped: ${e.error}.`); setOn(false); };
    r.onend = () => { setOn(false); setInterim(""); };
    try { r.start(); rec.current = r; setOn(true); sfx.sRec(true); } catch { setErr("Could not start the microphone."); }
  };
  const stop = () => { try { rec.current?.stop(); } catch { /* ignore */ } setOn(false); sfx.sRec(false); };
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2200); };
  const notes = tidy?.notes.join("\n") ?? "";
  return (
    <div className="ql-rw">
      <section className="ql-card">
        <p className="ql-label"><i />Speak</p>
        <div className="ql-mic">
          <button className={`ql-micbtn ${on ? "on" : ""}`} onClick={on ? stop : start} disabled={!supported} aria-pressed={on} aria-label={on ? "Stop listening" : "Start listening"}>
            <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2Z" fill="currentColor" /></svg>
          </button>
          <div className="ql-eq" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 40}ms`, animationPlayState: on ? "running" : "paused", opacity: on ? 1 : 0.25 }} data-k={pulse % 3} />)}</div>
        </div>
        <label className="ql-f" style={{ maxWidth: 260 }}>Language<select value={lang} onChange={(e) => setLang(e.target.value)} disabled={on}><option value="en-IN">English (India)</option><option value="hi-IN">Hindi</option><option value="en-US">English (US)</option><option value="en-GB">English (UK)</option></select></label>
        {!supported && <p className="ql-note warn">This browser has no speech recognition. Use Chrome or Edge, or type or paste into the box below.</p>}
        {err && <p className="ql-note warn">{err}</p>}
        <textarea className="ql-in" style={{ marginTop: 12 }} value={text + (interim ? (text ? " " : "") + interim : "")} onChange={(e) => { setText(e.target.value); setInterim(""); }} placeholder="Your words appear here. You can edit them." aria-label="Transcript" />
        <p className="ql-note">Speech recognition is done by your browser's own service, so the audio may go to the browser vendor. Axiom itself records and stores nothing.</p>
        <div className="ql-row" style={{ marginTop: 10 }}><button className="ql-btn ink" disabled={!text.trim() || on} onClick={() => { setTidy(tidyVoice(text)); sfx.qBell(); }}>Tidy into notes</button>{aiOn && <button className="ql-btn" disabled={!text.trim() || on || aiBusy} onClick={() => void aiTidy()}>{aiBusy ? "Working…" : "Tidy with AI"}</button>}<button className="ql-btn" onClick={() => { setText(""); setTidy(null); }}>Clear</button></div>
      </section>
      <section className="ql-card ql-out">
        <p className="ql-label"><i />Notes</p>
        {!tidy ? <p className="ql-empty">After you speak, press Tidy. It removes fillers, splits sentences and pulls out lines that sound like things to do.</p> : (<>
          <ul className="ql-notes">{tidy.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
          {tidy.actions.length > 0 && (<><p className="ql-label rel"><i />Looks like things to do</p><ul className="ql-acts">{tidy.actions.map((a, i) => { const d = extract(a, todayIso()); return <li key={i}><span>{a}{d.date ? <small> · {d.date}</small> : <small> · no date found</small>}</span><button className="ql-btn sm" onClick={() => setKr({ title: a.replace(/\.$/, ""), date: d.date })}>To Kronos</button></li>; })}</ul></>)}
          {tidy.hinglish.length > 0 && <p className="ql-note">Hindi words kept as spoken: {tidy.hinglish.join(", ")}.</p>}
          <div className="ql-row" style={{ marginTop: 14, flexWrap: "wrap" }}>
            <button className="ql-btn" onClick={() => { saveDoc({ title: "Voice note", kind: "voice", body: notes }); sfx.qBell(); flash("Saved to Library"); }}>Save</button>
            <button className="ql-btn" onClick={() => { patchQuill({ draft: notes, draftTitle: "Voice note", openId: null }); onUse(); }}>Edit in Write</button>
            <button className="ql-btn" onClick={() => { navigator.clipboard?.writeText(notes).then(() => flash("Copied"), () => flash("Copy was blocked by the browser")); }}>Copy</button>
          </div>
          {msg && <p className="ql-toast">{msg}</p>}
        </>)}
      </section>
      {kr && <KronosAdd title={kr.title} date={kr.date} onClose={() => setKr(null)} onKronos={onKronos} />}
    </div>
  );
}
