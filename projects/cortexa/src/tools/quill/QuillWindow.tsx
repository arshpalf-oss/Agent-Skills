import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { AIChip } from "../../components/AIChip";
import { useInbox } from "../../lib/handoff";
import type { Tool } from "../../lib/tools";
import "@fontsource/instrument-serif/400-italic.css";
import "./quill.css";
import { Write } from "./Write";
import { Rewrite } from "./Rewrite";
import { Letters } from "./Letters";
import { Voice } from "./Voice";
import { Library } from "./Library";

type View = "write" | "rewrite" | "letters" | "voice" | "library";
const TABS: [View, string][] = [["write", "Write"], ["rewrite", "Rewrite"], ["letters", "Letters"], ["voice", "Voice"], ["library", "Library"]];
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = () => { try { return sessionStorage.getItem("axiom-quill-intro") === "1"; } catch { return false; } };

export default function QuillWindow({ onBack, onSwitch }: { tool: Tool; onBack: () => void; onSwitch: (id: Tool["id"]) => void }) {
  const [view, setView] = useState<View>("write");
  const [seed, setSeed] = useState({ text: "", n: 0 });
  const [muted, setMuted] = useState(sfx.muted);
  const [intro, setIntro] = useState(() => !seen() && !reduced());
  const inbox = useInbox("quill").filter((x) => !x.read).length;
  const root = useRef<HTMLDivElement>(null); const main = useRef<HTMLElement>(null);

  // entrance: the signature draws itself, the sheet lifts away, the desk settles in
  useEffect(() => {
    if (!intro) return;
    const ctx = gsap.context(() => {
      const path = root.current!.querySelector<SVGPathElement>(".ql-sig path"); const len = path?.getTotalLength() ?? 600;
      gsap.set(path!, { strokeDasharray: len, strokeDashoffset: len });
      gsap.set(".ql-top,.ql-main", { opacity: 0 });
      gsap.timeline({ onComplete: () => { try { sessionStorage.setItem("axiom-quill-intro", "1"); } catch { /* ignore */ } setIntro(false); } })
        .to(".ql-introword", { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.7, ease: "power3.out" }, 0.1)
        .to(path!, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0.3)
        .call(() => sfx.qSheet(), undefined, 0.3)
        .call(() => sfx.qBell(), undefined, 1.35)
        .to(".ql-intro", { yPercent: -100, duration: 0.8, ease: "expo.inOut" }, 1.6)
        .to(".ql-top", { opacity: 1, duration: 0.5 }, 1.9)
        .to(".ql-main", { opacity: 1, duration: 0.6 }, 2.0);
    }, root.current!);
    return () => ctx.revert();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (intro || reduced() || !main.current) return;
    const c = gsap.fromTo(main.current.children, { opacity: 0, y: 18, rotateX: -4 }, { opacity: 1, y: 0, rotateX: 0, duration: 0.55, ease: "power3.out", stagger: 0.07, clearProps: "transform,opacity" });
    return () => { c.kill(); };
  }, [view, intro]);

  const go = (v: View) => { if (v !== view) { sfx.qSheet(); setView(v); } };
  const polishThis = (text: string) => { setSeed((s) => ({ text, n: s.n + 1 })); sfx.qSheet(); setView("rewrite"); };
  const toggle = () => { sfx.setMuted(!muted); setMuted(!muted); };
  return (
    <div className="ql" ref={root}>
      <header className="ql-top">
        <button className="ql-back" onClick={onBack}>← Home</button>
        <span className="ql-brand">Quill</span>
        <nav className="ql-tabs" aria-label="Quill views">{TABS.map(([v, n]) => <button key={v} className={view === v ? "on" : ""} onClick={() => go(v)}>{n}{v === "library" && inbox > 0 ? <b className="ql-badge">{inbox}</b> : null}</button>)}</nav>
        <AIChip task="quill" />
        <button className="ql-snd" onClick={toggle} aria-pressed={!muted}>{muted ? "Sound off" : "Sound on"}</button>
      </header>
      <main className="ql-main" ref={main}>
        {view === "write" && <Write onPolish={polishThis} onKronos={() => onSwitch("kronos")} onForge={() => onSwitch("forge")} />}
        {view === "rewrite" && <Rewrite seed={seed} onUse={() => setView("write")} onForge={() => onSwitch("forge")} />}
        {view === "letters" && <Letters onUse={() => setView("write")} onForge={() => onSwitch("forge")} />}
        {view === "voice" && <Voice onUse={() => setView("write")} onKronos={() => onSwitch("kronos")} />}
        {view === "library" && <Library onOpen={() => setView("write")} onPolish={polishThis} />}
      </main>
      {intro && (
        <div className="ql-intro" aria-hidden="true">
          <div className="ql-introword">Quill</div>
          <svg className="ql-sig" viewBox="0 0 420 70" width="min(420px,70vw)"><path d="M6 46 C 40 6, 60 6, 70 40 S 100 60, 120 30 S 150 10, 160 40 C 175 64, 200 20, 225 34 S 260 52, 290 26 C 310 8, 330 30, 350 38 S 395 36, 414 22" fill="none" stroke="#27408b" strokeWidth="3" strokeLinecap="round" /></svg>
        </div>
      )}
    </div>
  );
}
