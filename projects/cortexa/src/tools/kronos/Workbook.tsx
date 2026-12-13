import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { KIND_LABEL, SUBJECTS, longDate, uid, type Task } from "./data";

type Props = { task: Task; onPatch: (p: Partial<Task>) => void; onClose: () => void; onHandoff: (t: string) => void };
const fmt = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const TOOL_NAME = { scout: "Scout", quill: "Quill", forge: "Forge", study: "Study" } as const;

/** The workbook: a ledger that opens over the day. Checklist, notes, time log, linked items. */
export function Workbook({ task, onPatch, onClose, onHandoff }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"steps" | "notes" | "time" | "links">("steps");
  const [running, setRunning] = useState<number | null>(null);
  const [secs, setSecs] = useState(0);
  const [step, setStep] = useState("");

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".kr-book", { rotateX: -70, y: 60, opacity: 0, transformOrigin: "50% 100%" }, { rotateX: 0, y: 0, opacity: 1, duration: 0.7, ease: "back.out(1.2)" });
      gsap.fromTo(".kr-scrim", { opacity: 0 }, { opacity: 1, duration: 0.3 });
    }, root.current!);
    sfx.paper(true);
    root.current?.querySelector<HTMLElement>(".kr-book")?.focus();
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (running === null) return;
    const id = setInterval(() => setSecs(Math.floor((Date.now() - running) / 1000)), 500);
    return () => clearInterval(id);
  }, [running]);

  const stop = () => {
    if (running === null) return;
    const s = Math.floor((Date.now() - running) / 1000);
    setRunning(null); setSecs(0);
    if (s >= 1) onPatch({ sessions: [...task.sessions, { at: new Date().toISOString(), mins: Math.round((s / 60) * 10) / 10 }] });
    sfx.kClunk(false);
  };
  useEffect(() => () => { /* a running timer is dropped when the book closes */ }, []);

  const toggleStep = (id: string) => { sfx.kClunk(true); onPatch({ checklist: task.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) }); };
  const total = task.sessions.reduce((a, s) => a + s.mins, 0);
  const done = task.checklist.filter((c) => c.done).length;

  return (
    <div className="kr-modal" ref={root} role="dialog" aria-modal="true" aria-label={`Workbook: ${task.title}`}>
      <div className="kr-scrim" onClick={() => { stop(); onClose(); }} />
      <div className="kr-book" tabIndex={-1}>
        <button className="kr-x" onClick={() => { stop(); onClose(); }} aria-label="Close workbook">×</button>
        <p className="kr-eyebrow">{KIND_LABEL[task.kind]} · {task.subject}</p>
        <h2>{task.title}</h2>
        <p className="kr-sub">{task.date ? longDate(task.date) : "Backlog"}{task.time ? ` at ${task.time}` : ""}</p>
        <div className="kr-tabs" role="tablist">
          {([["steps", `Checklist ${task.checklist.length ? `${done}/${task.checklist.length}` : ""}`], ["notes", "Notes"], ["time", `Time ${total ? `${Math.round(total)}m` : ""}`], ["links", `Linked ${task.links.length || ""}`]] as const).map(([id, l]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => { setTab(id); sfx.paper(false); }}>{l}</button>
          ))}
        </div>
        <div className="kr-page">
          {tab === "steps" && (
            <>
              <ul className="kr-steps">
                {task.checklist.map((c) => (
                  <li key={c.id} className={c.done ? "done" : ""}>
                    <button className={`kr-tick ${c.done ? "on" : ""}`} role="checkbox" aria-checked={c.done} aria-label={c.t} onClick={() => toggleStep(c.id)} />
                    <span>{c.t}</span>
                    <button className="kr-del" aria-label={`Remove ${c.t}`} onClick={() => onPatch({ checklist: task.checklist.filter((x) => x.id !== c.id) })}>×</button>
                  </li>
                ))}
              </ul>
              {task.checklist.length === 0 && <p className="kr-empty">No steps yet. Break it into pieces you can finish in one sitting.</p>}
              <form className="kr-inline" onSubmit={(e) => { e.preventDefault(); if (!step.trim()) return; onPatch({ checklist: [...task.checklist, { id: uid(), t: step.trim(), done: false }] }); setStep(""); sfx.paper(true); }}>
                <input value={step} onChange={(e) => setStep(e.target.value)} placeholder="Add a step" aria-label="New step" />
                <button className="kr-btn brass" type="submit">Add</button>
              </form>
            </>
          )}
          {tab === "notes" && <textarea className="kr-notes" value={task.notes} onChange={(e) => onPatch({ notes: e.target.value })} placeholder="Notes, links, what to ask in class…" aria-label="Notes" />}
          {tab === "time" && (
            <>
              <div className="kr-timer"><span className="kr-clock">{fmt(running === null ? 0 : secs)}</span>
                {running === null
                  ? <button className="kr-btn brass" onClick={() => { setRunning(Date.now()); sfx.kWind(5); }}>Start session</button>
                  : <button className="kr-btn" onClick={stop}>Stop and log</button>}
              </div>
              <ul className="kr-log">
                {task.sessions.slice().reverse().map((s, i) => <li key={i}><span>{new Date(s.at).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}</span><b>{s.mins} min</b></li>)}
              </ul>
              {task.sessions.length === 0 && <p className="kr-empty">No sessions logged. Start the timer when you sit down.</p>}
            </>
          )}
          {tab === "links" && (
            <>
              <ul className="kr-links">
                {task.links.map((l, i) => <li key={i}><b>{TOOL_NAME[l.tool]}</b><span>{l.label}</span><button className="kr-btn ghost" onClick={() => onHandoff(l.tool)}>Open</button></li>)}
              </ul>
              {task.links.length === 0 && <p className="kr-empty">Nothing linked yet. Items sent from Scout, Quill, Forge or Study will land here.</p>}
              <div className="kr-ask">
                {(["scout", "quill", "forge"] as const).map((t) => <button key={t} className="kr-btn ghost" onClick={() => { onPatch({ links: [...task.links, { tool: t, label: `${TOOL_NAME[t]}: ${task.title} (sample link)` }] }); sfx.paper(true); }}>Link {TOOL_NAME[t]}</button>)}
              </div>
            </>
          )}
        </div>
        <div className="kr-book-foot">
          <label>Subject
            <select value={task.subject} onChange={(e) => onPatch({ subject: e.target.value })}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label className="kr-check"><input type="checkbox" checked={task.remind} onChange={(e) => onPatch({ remind: e.target.checked })} /> Remind me</label>
        </div>
      </div>
    </div>
  );
}
