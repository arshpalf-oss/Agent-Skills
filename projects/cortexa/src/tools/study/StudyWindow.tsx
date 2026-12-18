import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { AIChip } from "../../components/AIChip";
import type { Tool } from "../../lib/tools";
import "./study.css";
import { Intro } from "./Intro";
import { DiscCursor } from "./DiscCursor";
import { Desk } from "./Desk";
import { Capture } from "./Capture";
import { NotesView } from "./NotesView";
import { ExamSheets } from "./ExamSheets";
import { Cards } from "./Cards";
import { PasteImport } from "./PasteImport";
import { Search } from "./Search";
import { useStudy } from "./studyStore";

type View = "desk" | "capture" | "notes" | "exam" | "cards";
const TABS: [View, string][] = [["desk", "Desk"], ["capture", "Capture"], ["notes", "Notes"], ["cards", "Cards"], ["exam", "Exam sheets"]];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = () => { try { return sessionStorage.getItem("axiom-study-intro") === "1"; } catch { return false; } };

export default function StudyWindow({ onBack, onSwitch }: { tool: Tool; onBack: () => void; onSwitch: (id: string) => void }) {
  const [st] = useStudy();
  const [view, setView] = useState<View>("desk");
  const [pick, setPick] = useState<string | null>(null);
  const [intro, setIntro] = useState(() => !seen() && !reduced());
  const [muted, setMuted] = useState(sfx.muted);
  const main = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [find, setFind] = useState(false);
  const [paste, setPaste] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = !!(e.target as HTMLElement).closest("input,textarea,select");
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (!typing && e.key === "/")) { e.preventDefault(); sfx.sTap(); setFind(true); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  // tilt: tiles marked data-tilt lean toward a mouse pointer (not on touch, not with reduced motion)
  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || reduced()) return;
    const t = (e.target as HTMLElement).closest<HTMLElement>("[data-tilt]"); if (!t) return;
    if (t.closest(".sd-orbit")) { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); return; }
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    t.classList.add("hot"); t.style.setProperty("--ry", `${(x - 0.5) * 7}deg`); t.style.setProperty("--rx", `${(0.5 - y) * 7}deg`);
    t.style.setProperty("--gx", `${x * 100}%`); t.style.setProperty("--gy", `${y * 100}%`); t.style.setProperty("--go", "1");
  };
  const untilt = (e: React.PointerEvent) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>("[data-tilt]"); if (!t || t.contains(e.relatedTarget as Node | null)) return;
    t.classList.remove("hot"); t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); t.style.setProperty("--go", "0");
  };

  const reveal = () => {
    const m = main.current; if (!m) return;
    const rm = reduced();
    const h = m.querySelectorAll(".sd-h1 .sd-ch"), rv = m.querySelectorAll("[data-rv]");
    if (rm) { gsap.set([h, rv], { clearProps: "all" }); return; }
    const tl = gsap.timeline();
    if (h.length) tl.fromTo(h, { opacity: 0, filter: "blur(18px)", xPercent: -30 }, { opacity: 1, filter: "blur(0px)", xPercent: 0, duration: 0.8, ease: "power3.out", stagger: 0.035, clearProps: "filter,transform,opacity" }, 0);
    m.querySelectorAll<HTMLElement>("[data-count]").forEach((e) => { const n = Number(e.dataset.count), o = { v: 0 }; gsap.to(o, { v: n, duration: 1.1, delay: 0.5, ease: "power2.out", onUpdate: () => { e.textContent = String(Math.round(o.v)); } }); });
    tl.fromTo(rv, { opacity: 0, y: 22, scale: 0.955 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "power3.out", stagger: 0.08, clearProps: "transform,opacity" }, h.length ? 0.5 : 0);
  };
  useEffect(() => { if (!intro) reveal(); }, [view, intro]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (intro) { const m = main.current; if (m) gsap.set(m.querySelectorAll(".sd-h1 .sd-ch,[data-rv]"), { opacity: 0 }); } }, [intro]);

  const go = (v: View, id?: string, line?: string) => { if (id) setPick(id); setFocus(line ?? null); if (v !== view) { sfx.sPage(); setView(v); } };
  const toggle = () => { sfx.setMuted(!muted); setMuted(!muted); };
  const finishIntro = () => { try { sessionStorage.setItem("axiom-study-intro", "1"); } catch { /* ignore */ } setIntro(false); };

  return (
    <div className="sd">
      <DiscCursor />
      <header className="sd-top">
        <button className="sd-back" onClick={onBack}>← Home</button>
        <span className="sd-brand">Study</span>
        <nav className="sd-tabs" aria-label="Study views">{TABS.map(([v, n]) => <button key={v} className={view === v ? "on" : ""} onClick={() => go(v)}>{n}</button>)}</nav>
        <button className="sd-snd" onClick={() => { sfx.sTap(); setFind(true); }} aria-label="Search notes">Search · /</button>
        <AIChip task="study" />
        <button className="sd-snd" onClick={toggle} aria-pressed={!muted}>{muted ? "Sound off" : "Sound on"}</button>
      </header>
      <main className="sd-main" ref={main} key={view} onPointerMove={tilt} onPointerOut={untilt}>
        {view === "desk" && <Desk lectures={st.lectures} sent={st.sent} onGo={(v) => go(v)} onOpen={(id, v) => go(v, id)} onPaste={() => { sfx.sTap(); setPaste(true); }} onSubject={(sub) => { const l = st.lectures.find((x) => x.status === "built" && x.subject === sub); if (l) go("notes", l.id); else go("capture"); }} />}
        {view === "capture" && <Capture onBuilt={(id) => go("notes", id)} />}
        {view === "notes" && <NotesView id={pick} focus={focus} onPick={setPick} onExam={() => go("exam")} onKronos={() => onSwitch("kronos")} />}
        {view === "cards" && <Cards />}
        {view === "exam" && <ExamSheets id={pick} onPick={setPick} onKronos={() => onSwitch("kronos")} />}
      </main>
      {paste && <PasteImport onClose={() => setPaste(false)} onKronos={() => onSwitch("kronos")} />}
      {find && <Search onClose={() => setFind(false)} onOpen={(lec, line) => { setFind(false); go("notes", lec, line); }} />}
      {intro && <Intro onReveal={reveal} onDone={finishIntro} />}
    </div>
  );
}
