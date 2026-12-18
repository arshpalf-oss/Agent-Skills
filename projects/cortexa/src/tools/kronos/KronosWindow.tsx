import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Intro } from "../study/Intro";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/instrument-serif/400.css";
import "./kronos.css";
import { sfx } from "../../lib/audio";
import { AIChip } from "../../components/AIChip";
import { reducedMotion } from "../../lib/motion";
import { type Tool } from "../../lib/tools";
import { AddDeadline } from "./AddDeadline";
import { DaySheet } from "./DaySheet";
import { Composer } from "./Composer";
import { Dial } from "./Dial";
import { useMarks } from "./marks";
import { useTrail } from "./trail";
import type { PieceType } from "./pieces";
import { Gears } from "./Gears";
import { Backup } from "./Backup";
import { Notes, type NotesJump } from "./Notes";
import { DayNotebook } from "./DayNotebook";
import { Flow } from "./Flow";
import { Insights } from "./Insights";
import { MonthGrid } from "./MonthGrid";
import { Reminders, dueSoon } from "./Reminders";
import { Tomorrow } from "./Tomorrow";
import { Today } from "./Today";
import { Vault } from "./Vault";
import { useVault } from "./vaultStore";
import { useFocus } from "./focus";
import { Workbook } from "./Workbook";
import { parse, todayIso, type Kind } from "./data";
import { useKronos } from "./store";

type Props = { tool: Tool; onBack: () => void; onSwitch: (id: Tool["id"]) => void };
type View = "today" | "day" | "month" | "insights" | "flow" | "notes" | "plan";
const DOCK: { id: View; label: string; icon: string }[] = [
  { id: "today", label: "Today", icon: "M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" },
  { id: "day", label: "Day", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2" },
  { id: "month", label: "Month", icon: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { id: "insights", label: "Insights", icon: "M5 19V10M11 19V5M17 19v-6M3 19h18" },
  { id: "flow", label: "Flow", icon: "M4 5h5v4H4zM15 15h5v4h-5zM9 7h3a3 3 0 0 1 3 3v5" },
  { id: "notes", label: "Notes", icon: "M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M10 8h5M10 12h5" },
  { id: "plan", label: "Plan", icon: "M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM15 16h4M17 14v4" },
];
function Dock({ view, onView, className }: { view: View; onView: (v: View) => void; className: string }) {
  return (
    <nav className={className} aria-label="Views">
      {DOCK.map((d) => (
        <button key={d.id} className={view === d.id ? "on" : ""} aria-current={view === d.id ? "page" : undefined} onClick={() => onView(d.id)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={d.icon} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span>{d.label}</span>
        </button>
      ))}
    </nav>
  );
}
const BASE = import.meta.env.BASE_URL;

export function KronosWindow({ onBack, onSwitch }: Props) {
  const { tasks, dispatch } = useKronos();
  const root = useRef<HTMLDivElement>(null);
  const [intro, setIntro] = useState(() => { try { return !reducedMotion() && sessionStorage.getItem("axiom-kronos-intro") !== "1"; } catch { return !reducedMotion(); } });
  const revealK = useCallback(() => {
    if (!root.current) return;
    gsap.context(() => { gsap.fromTo(".kr-in", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.09, ease: "power3.out", clearProps: "transform,opacity" }); }, root.current);
    sfx.kWind(8);
  }, []);
  const doneK = useCallback(() => { try { sessionStorage.setItem("axiom-kronos-intro", "1"); } catch { /* ignore */ } setIntro(false); }, []);
  const today = useMemo(() => todayIso(), []);
  const [view, setView] = useState<View>("today");
  const [sel, setSel] = useState(today);
  const [ym, setYm] = useState(() => ({ y: parse(today).getFullYear(), m: parse(today).getMonth() }));
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [rem, setRem] = useState(false);
  const [toast, setToast] = useState("");
  const [muted, setMuted] = useState(sfx.muted);
  const [hidden, setHidden] = useState(false);
  const toastT = useRef<number>(0);
  const { vault, add: vAdd, del: vDel } = useVault();
  const [jump, setJump] = useState<NotesJump | null>(null);
  const { marks, set: setMark, del: delMark } = useMarks();
  const { trail, patch: patchTrail } = useTrail();
  const [comp, setComp] = useState<{ date: string; piece: PieceType } | null>(null);

  const say = useCallback((m: string) => { setToast(m); clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToast(""), 3600); }, []);
  const task = tasks.find((t) => t.id === open) ?? null;
  const due = dueSoon(tasks, today);
  const nextTask = tasks.filter((t) => !t.done && t.date && t.date >= today).sort((a, b) => (a.date! + (a.time ?? "")).localeCompare(b.date! + (b.time ?? "")))[0];
  const focus = useFocus((mins) => { sfx.kChime(1); if (nextTask) { dispatch({ type: "patch", id: nextTask.id, patch: { sessions: [...nextTask.sessions, { at: new Date().toISOString(), mins }] } }); say(`${mins} min logged to ${nextTask.title}`); } else say(`${mins} min session done`); });
  const kinds = useMemo(() => {
    const r: Record<string, Kind[]> = {};
    tasks.forEach((t) => { if (t.date && !t.done) (r[t.date] ??= []).push(t.kind); });
    return r;
  }, [tasks]);

  const pick = useCallback((d: string) => { setSel(d); const p = parse(d); setYm((c) => (c.y === p.getFullYear() && c.m === p.getMonth() ? c : { y: p.getFullYear(), m: p.getMonth() })); }, []);
  const stepMonth = useCallback((n: number) => {
    setYm((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
    setSel((s) => { const p = parse(s); const d = new Date(p.getFullYear(), p.getMonth() + n, 1); const max = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(p.getDate(), max)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  }, []);

  // entrance: crown winds, enamel curtain parts, panels arrive
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (reducedMotion()) { gsap.set(".kr-curtain", { display: "none" }); return; }
      if (intro) { gsap.set(".kr-curtain", { display: "none" }); gsap.set(".kr-in", { opacity: 0 }); gsap.fromTo(".kr-line", { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power3.inOut", delay: 1.4 }); return; }
      const tl = gsap.timeline();
      tl.fromTo(".kr-line", { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power3.inOut" }, 0)
        .to(".kr-curtain", { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, 0.8)
        .set(".kr-curtain", { display: "none" })
        .fromTo(".kr-in", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.09, ease: "power3.out", clearProps: "transform" }, 1.05);
      sfx.kWind(8);
    }, root.current!);
    return () => ctx.revert();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // view change: a quiet cross-fade with a short slide
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reducedMotion()) return;
    const c = gsap.fromTo(".kr-stage > *", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", clearProps: "transform" });
    return () => { c.kill(); };
  }, [view]);

  // the movement ticks once a second while the window is visible
  useEffect(() => {
    let odd = false;
    const id = setInterval(() => { if (!document.hidden && !muted) sfx.kTick((odd = !odd), 0.5); }, 1000);
    const vis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, [muted]);

  // one sample reminder arrives a little after opening
  useEffect(() => {
    const id = window.setTimeout(() => {
      const next = dueSoon(tasks, today)[0];
      if (next) { sfx.kChime(1); say(`Reminder (sample): ${next.title}`); }
    }, 14000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (comp) setComp(null); else if (open) setOpen(null); else if (adding) setAdding(false); else if (rem) setRem(false); else { sfx.back(); onBack(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [comp, open, adding, rem, onBack]);

  const setView2 = (v: View) => { if (v !== view) { sfx.kClunk(true); setView(v); } };
  const handoff = (t: string) => { say(`Opening ${t[0].toUpperCase()}${t.slice(1)}`); window.setTimeout(() => { setOpen(null); onSwitch(t as Tool["id"]); }, 700); };

  return (
    <div className="kr" ref={root}>
      {intro && <Intro variant="kronos" onReveal={revealK} onDone={doneK} />}
      <div className="kr-bg" aria-hidden="true">
        <Gears paused={hidden || !!open || adding || !!comp} />
        <video className="kr-loop" muted loop autoPlay playsInline preload="auto" onError={(e) => ((e.target as HTMLElement).style.display = "none")} poster="">
          <source src={`${BASE}kronos/movement.webm`} type="video/webm" /><source src={`${BASE}kronos/movement.mp4`} type="video/mp4" />
        </video>
        <div className="kr-vignette" />
      </div>
      <div className="kr-curtain" aria-hidden="true"><span className="kr-line" /><p>Kronos</p></div>

      <header className="kr-nav kr-in">
        <button className="kr-back" onClick={() => { sfx.back(); onBack(); }} aria-label="Back to Axiom">‹ Axiom</button>
        <h1 className="kr-serif">Kronos<small className="kr-mono">time, kept</small></h1>
        <Dock className="kr-dock" view={view} onView={setView2} />
        <div className="kr-tools">
          <AIChip task="kronos" />
          <button className="kr-bell" onClick={() => { setRem(true); }} aria-label={`Reminders, ${due.length} due soon`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm-2 15a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {due.length > 0 && <b>{due.length}</b>}
          </button>
          <Backup />
          <button className="kr-mute" onClick={() => { const m = !muted; sfx.setMuted(m); setMuted(m); if (!m) sfx.kClunk(true); }} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"}>{muted ? "Sound off" : "Sound on"}</button>
        </div>
      </header>

      <main className="kr-stage">
        {view === "today" && <Today today={today} tasks={tasks} vault={vault[today] ?? []} focus={focus} paused={hidden || !!open || adding} onOpen={(id) => { sfx.paper(true); setOpen(id); }} onReminders={() => setRem(true)} onDay={() => { pick(today); setView2("day"); }} onCapture={(t) => { vAdd(today, /^https?:\/\//i.test(t) ? "link" : "note", t); sfx.paper(true); say("Kept in today's vault"); }} />}
        {view === "day" && (
          <div className="kr-daywrap">
            <div className="kr-dial-col kr-in"><Dial year={ym.y} month={ym.m} selected={sel} today={today} kindsByDate={kinds} trail={trail} onTrail={patchTrail} onSelect={pick} onMonth={stepMonth} />
              <button className="kr-btn ghost kr-today-btn" onClick={() => pick(today)}>Back to today</button></div>
            <div className="kr-col kr-in">
              <div className="kr-panel"><DaySheet date={sel} today={today} tasks={tasks} mark={marks[sel]} onMark={() => setComp({ date: sel, piece: marks[sel]?.piece ?? "pawn" })} onToggle={(id) => dispatch({ type: "toggle", id })} onOpen={(id) => { sfx.paper(true); setOpen(id); }} onAdd={() => setAdding(true)} onCarry={(ids) => { ids.forEach((id) => dispatch({ type: "move", id, date: today })); sfx.kChime(0.9); say(`${ids.length} moved to today`); }} /></div>
              <div className="kr-panel"><DayNotebook date={sel} onOpen={(page) => { setJump({ page, n: Date.now() }); setView2("notes"); }} /></div>
              <div className="kr-panel"><Vault date={sel} items={vault[sel] ?? []} onAdd={(k, t, m) => vAdd(sel, k, t, m)} onDel={(id) => vDel(sel, id)} /></div>
            </div>

          </div>
        )}
        {view === "month" && <div className="kr-panel kr-monthwrap"><MonthGrid year={ym.y} month={ym.m} selected={sel} today={today} tasks={tasks} marks={marks} trail={trail} paused={hidden || !!open || adding || !!comp || view !== "month"} onPlace={(date, piece) => setComp({ date, piece })} onSelect={(d) => { pick(d); }} onMonth={stepMonth} /></div>}
        {view === "insights" && <Insights today={today} tasks={tasks} vault={vault} marks={marks} onDay={(d) => { pick(d); setView2("day"); }} />}
        {view === "flow" && <Flow today={today} tasks={tasks} vault={vault} marks={marks} paused={hidden || !!open || adding || !!comp || view !== "flow"} onOpenTask={(id) => { sfx.paper(true); setOpen(id); }} onDay={(d) => { pick(d); setView2("day"); }} />}
        {view === "notes" && <Notes date={sel} jump={jump} onDay={(d) => { pick(d); setView2("day"); }} />}
        {view === "plan" && <div className="kr-panel"><Tomorrow today={today} tasks={tasks} onMove={(id, date, slot) => dispatch({ type: "move", id, date, slot })} onOpen={(id) => setOpen(id)} /></div>}
      </main>

      <Dock className="kr-tabbar" view={view} onView={setView2} />

      {task && <Workbook key={task.id} task={task} onPatch={(p) => dispatch({ type: "patch", id: task.id, patch: p })} onClose={() => setOpen(null)} onHandoff={handoff} />}
      {adding && <AddDeadline today={today} defaultDate={sel} onAdd={(t) => { dispatch({ type: "add", task: t }); if (t.date) pick(t.date); say("Deadline saved"); }} onClose={() => setAdding(false)} />}
      {comp && <Composer key={comp.date + comp.piece} date={comp.date} piece={comp.piece} existing={marks[comp.date]} onSave={(pc, t) => { setMark(comp.date, pc, t); setComp(null); say("Bookmark placed"); }} onDelete={() => { delMark(comp.date); setComp(null); say("Bookmark removed"); }} onClose={() => setComp(null)} />}
      {rem && <Reminders tasks={tasks} today={today} onClose={() => setRem(false)} onOpen={(id) => setOpen(id)} />}
      <div className={`kr-toast ${toast ? "on" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
export default KronosWindow;
