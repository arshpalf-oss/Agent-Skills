import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/dm-mono/400.css";
import "@fontsource/dm-mono/500.css";
import "./kronos.css";
import { sfx } from "../../lib/audio";
import { reducedMotion } from "../../lib/motion";
import { type Tool } from "../../lib/tools";
import { AddDeadline } from "./AddDeadline";
import { DaySheet } from "./DaySheet";
import { Dial } from "./Dial";
import { Gears } from "./Gears";
import { MonthGrid } from "./MonthGrid";
import { Reminders, dueSoon } from "./Reminders";
import { Tomorrow } from "./Tomorrow";
import { Workbook } from "./Workbook";
import { parse, todayIso, type Kind } from "./data";
import { useKronos } from "./store";

type Props = { tool: Tool; onBack: () => void; onSwitch: (id: Tool["id"]) => void };
type View = "day" | "month" | "tomorrow";
const BASE = import.meta.env.BASE_URL;

export function KronosWindow({ onBack, onSwitch }: Props) {
  const { tasks, dispatch } = useKronos();
  const root = useRef<HTMLDivElement>(null);
  const today = useMemo(() => todayIso(), []);
  const [view, setView] = useState<View>("day");
  const [sel, setSel] = useState(today);
  const [ym, setYm] = useState(() => ({ y: parse(today).getFullYear(), m: parse(today).getMonth() }));
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [rem, setRem] = useState(false);
  const [toast, setToast] = useState("");
  const [muted, setMuted] = useState(sfx.muted);
  const [hidden, setHidden] = useState(false);
  const toastT = useRef<number>(0);

  const say = useCallback((m: string) => { setToast(m); clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToast(""), 3600); }, []);
  const task = tasks.find((t) => t.id === open) ?? null;
  const due = dueSoon(tasks, today);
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
      const tl = gsap.timeline();
      tl.fromTo(".kr-crown-i", { rotate: -360 }, { rotate: 0, duration: 1.1, ease: "power3.inOut" }, 0)
        .to(".kr-curtain", { clipPath: "circle(0% at 50% 50%)", duration: 1, ease: "expo.inOut" }, 0.7)
        .set(".kr-curtain", { display: "none" })
        .fromTo(".kr-in", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.09, ease: "power3.out", clearProps: "transform" }, 1.05);
      sfx.kWind(8);
    }, root.current!);
    return () => ctx.revert();
  }, []);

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
      if (open) setOpen(null); else if (adding) setAdding(false); else if (rem) setRem(false); else { sfx.back(); onBack(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, adding, rem, onBack]);

  const setView2 = (v: View) => { if (v !== view) { sfx.kClunk(true); setView(v); } };
  const handoff = (t: string) => { say(`Opening ${t[0].toUpperCase()}${t.slice(1)}`); window.setTimeout(() => { setOpen(null); onSwitch(t as Tool["id"]); }, 700); };

  return (
    <div className="kr" ref={root}>
      <div className="kr-bg" aria-hidden="true">
        <Gears paused={hidden || !!open || adding} />
        <video className="kr-loop" muted loop autoPlay playsInline preload="auto" onError={(e) => ((e.target as HTMLElement).style.display = "none")} poster="">
          <source src={`${BASE}kronos/movement.webm`} type="video/webm" /><source src={`${BASE}kronos/movement.mp4`} type="video/mp4" />
        </video>
        <div className="kr-vignette" />
      </div>
      <div className="kr-curtain" aria-hidden="true"><div className="kr-crown-i"><i /><i /><i /><i /><i /><i /></div><p>Kronos</p></div>

      <header className="kr-nav kr-in">
        <button className="kr-back" onClick={() => { sfx.back(); onBack(); }} aria-label="Back to Axiom">‹ Axiom</button>
        <h1>Kronos</h1>
        <nav className="kr-views" aria-label="Views">
          {([["day", "Day"], ["month", "Month"], ["tomorrow", "Tomorrow"]] as const).map(([id, l]) => <button key={id} className={view === id ? "on" : ""} onClick={() => setView2(id)}>{l}</button>)}
        </nav>
        <div className="kr-tools">
          <button className="kr-bell" onClick={() => { setRem(true); }} aria-label={`Reminders, ${due.length} due soon`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm-2 15a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {due.length > 0 && <b>{due.length}</b>}
          </button>
          <button className="kr-mute" onClick={() => { const m = !muted; sfx.setMuted(m); setMuted(m); if (!m) sfx.kClunk(true); }} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"}>{muted ? "Sound off" : "Sound on"}</button>
        </div>
      </header>

      <main className="kr-stage">
        {view === "day" && (
          <div className="kr-daywrap">
            <div className="kr-dial-col kr-in"><Dial year={ym.y} month={ym.m} selected={sel} today={today} kindsByDate={kinds} onSelect={pick} onMonth={stepMonth} />
              <button className="kr-btn ghost kr-today-btn" onClick={() => pick(today)}>Back to today</button></div>
            <div className="kr-in kr-panel"><DaySheet date={sel} today={today} tasks={tasks} onToggle={(id) => dispatch({ type: "toggle", id })} onOpen={(id) => { sfx.paper(true); setOpen(id); }} onAdd={() => setAdding(true)} onCarry={(ids) => { ids.forEach((id) => dispatch({ type: "move", id, date: today })); sfx.kChime(0.9); say(`${ids.length} moved to today`); }} /></div>
            <div className="kr-mobile-cal kr-in"><MonthGrid year={ym.y} month={ym.m} selected={sel} today={today} tasks={tasks} onSelect={pick} onMonth={stepMonth} /></div>
          </div>
        )}
        {view === "month" && <div className="kr-panel kr-monthwrap"><MonthGrid year={ym.y} month={ym.m} selected={sel} today={today} tasks={tasks} onSelect={(d) => { pick(d); setView("day"); }} onMonth={stepMonth} /></div>}
        {view === "tomorrow" && <div className="kr-panel"><Tomorrow today={today} tasks={tasks} onMove={(id, date, slot) => dispatch({ type: "move", id, date, slot })} onOpen={(id) => setOpen(id)} /></div>}
      </main>

      <nav className="kr-tabbar" aria-label="Views">
        {([["day", "Day"], ["month", "Month"], ["tomorrow", "Tomorrow"]] as const).map(([id, l]) => <button key={id} className={view === id ? "on" : ""} onClick={() => setView2(id)}>{l}</button>)}
      </nav>

      {task && <Workbook key={task.id} task={task} onPatch={(p) => dispatch({ type: "patch", id: task.id, patch: p })} onClose={() => setOpen(null)} onHandoff={handoff} />}
      {adding && <AddDeadline today={today} defaultDate={sel} onAdd={(t) => { dispatch({ type: "add", task: t }); if (t.date) pick(t.date); say("Deadline saved"); }} onClose={() => setAdding(false)} />}
      {rem && <Reminders tasks={tasks} today={today} onClose={() => setRem(false)} onOpen={(id) => setOpen(id)} />}
      <div className={`kr-toast ${toast ? "on" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
export default KronosWindow;
