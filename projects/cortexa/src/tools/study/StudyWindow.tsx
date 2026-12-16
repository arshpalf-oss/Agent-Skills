import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import type { Tool } from "../../lib/tools";
import "./study.css";
import { Intro } from "./Intro";
import { DiscCursor } from "./DiscCursor";
import { Desk } from "./Desk";
import { Capture } from "./Capture";
import { NotesView } from "./NotesView";
import { ExamSheets } from "./ExamSheets";
import { useStudy } from "./studyStore";

type View = "desk" | "capture" | "notes" | "exam";
const TABS: [View, string][] = [["desk", "Desk"], ["capture", "Capture"], ["notes", "Notes"], ["exam", "Exam sheets"]];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = () => { try { return sessionStorage.getItem("axiom-study-intro") === "1"; } catch { return false; } };

export default function StudyWindow({ onBack, onSwitch }: { tool: Tool; onBack: () => void; onSwitch: (id: string) => void }) {
  const [st] = useStudy();
  const [view, setView] = useState<View>("desk");
  const [pick, setPick] = useState<string | null>(null);
  const [intro, setIntro] = useState(() => !seen() && !reduced());
  const [muted, setMuted] = useState(sfx.muted);
  const main = useRef<HTMLDivElement>(null);

  const reveal = () => {
    const m = main.current; if (!m) return;
    const rm = reduced();
    const h = m.querySelectorAll(".sd-h1 .sd-ch"), rv = m.querySelectorAll("[data-rv]");
    if (rm) { gsap.set([h, rv], { clearProps: "all" }); return; }
    const tl = gsap.timeline();
    if (h.length) tl.fromTo(h, { opacity: 0, filter: "blur(18px)", xPercent: -30 }, { opacity: 1, filter: "blur(0px)", xPercent: 0, duration: 0.8, ease: "power3.out", stagger: 0.035, clearProps: "filter,transform,opacity" }, 0);
    tl.fromTo(rv, { opacity: 0, y: 22, scale: 0.955 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "power3.out", stagger: 0.08, clearProps: "transform,opacity" }, h.length ? 0.5 : 0);
  };
  useEffect(() => { if (!intro) reveal(); }, [view, intro]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (intro) { const m = main.current; if (m) gsap.set(m.querySelectorAll(".sd-h1 .sd-ch,[data-rv]"), { opacity: 0 }); } }, [intro]);

  const go = (v: View, id?: string) => { if (id) setPick(id); if (v !== view) { sfx.sPage(); setView(v); } };
  const toggle = () => { sfx.setMuted(!muted); setMuted(!muted); };
  const finishIntro = () => { try { sessionStorage.setItem("axiom-study-intro", "1"); } catch { /* ignore */ } setIntro(false); };

  return (
    <div className="sd">
      <DiscCursor />
      <header className="sd-top">
        <button className="sd-back" onClick={onBack}>← Home</button>
        <span className="sd-brand">Study</span>
        <nav className="sd-tabs" aria-label="Study views">{TABS.map(([v, n]) => <button key={v} className={view === v ? "on" : ""} onClick={() => go(v)}>{n}</button>)}</nav>
        <button className="sd-snd" onClick={toggle} aria-pressed={!muted}>{muted ? "Sound off" : "Sound on"}</button>
      </header>
      <main className="sd-main" ref={main} key={view}>
        {view === "desk" && <Desk lectures={st.lectures} sent={st.sent} onGo={(v) => go(v)} onOpen={(id, v) => go(v, id)} />}
        {view === "capture" && <Capture onBuilt={(id) => go("notes", id)} />}
        {view === "notes" && <NotesView id={pick} onPick={setPick} onExam={() => go("exam")} />}
        {view === "exam" && <ExamSheets id={pick} onPick={setPick} onKronos={() => onSwitch("kronos")} />}
      </main>
      {intro && <Intro onReveal={reveal} onDone={finishIntro} />}
    </div>
  );
}
