import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { quality, type Mode } from "../lib/quality";
import { scrollStore } from "../lib/store";

export const CHAPTERS = ["Hero", "Manifesto", "Constellation", "Tools", "Dashboard", "Playground", "Flow", "Terminal"];

type P = {
  chapter: number;
  sound: boolean;
  onSound: () => void;
  onPalette: () => void;
  onJump: (i: number) => void;
  cursorLabel: string;
};

/** Fixed interface above the world: top bar, chapter rail, readouts and the cursor follower. */
export function Hud({ chapter, sound, onSound, onPalette, onJump, cursorLabel }: P) {
  const clock = useRef<HTMLSpanElement>(null);
  const xy = useRef<HTMLSpanElement>(null);
  const cur = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  const bar = useRef<HTMLElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const [mode, setModeState] = useState<Mode>(quality.mode());
  useEffect(() => scrollStore.subscribe((p) => {
    if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    if (pct.current) pct.current.textContent = `${Math.round(p * 100)}%`;
  }), []);
  const cycle = () => { const n: Mode = mode === "auto" ? "low" : mode === "low" ? "high" : "auto"; quality.setMode(n); setModeState(n); };

  useEffect(() => {
    const tick = () => clock.current && (clock.current.textContent = new Date().toLocaleTimeString("en-GB"));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = cur.current!;
    const xt = gsap.quickTo(c, "x", { duration: 0.35, ease: "power3.out" });
    const yt = gsap.quickTo(c, "y", { duration: 0.35, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      xt(e.clientX); yt(e.clientY);
      c.style.opacity = "1";
      if (xy.current) xy.current.textContent = `${String(Math.round(e.clientX)).padStart(4, "0")} / ${String(Math.round(e.clientY)).padStart(4, "0")}`;
      const t = (e.target as Element | null)?.closest("[data-cursor]") as HTMLElement | null;
      setLabel(t?.dataset.cursor ?? "");
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const shown = label || cursorLabel;
  useEffect(() => {
    gsap.to(cur.current, { scale: shown ? 1 : 0.28, duration: 0.4, ease: "power3.out", overwrite: "auto" });
  }, [shown]);

  return (
    <>
      <header className="topbar" data-ui>
        <span className="wordmark">AXIOM</span>
        <span className="mono dim status"><i className="dot" /> {CHAPTERS[chapter].toUpperCase()}</span>
        <div className="top-right">
          <span className="mono dim" ref={clock} />
          <button className="kbd mono" onClick={cycle} data-cursor="Graphics quality" aria-label="Graphics quality">GFX {mode.toUpperCase()}</button>
          <button className="kbd mono" onClick={onPalette} data-cursor="Commands">Ctrl K</button>
          <button className={`switch ${sound ? "on" : ""}`} role="switch" aria-checked={sound} onClick={onSound}>
            <span className="mono">SOUND</span>
            <span className="track"><span className="thumb" /></span>
          </button>
        </div>
      </header>

      <nav className="rail" aria-label="Chapters" data-ui>
        {CHAPTERS.map((c, i) => (
          <button key={c} className={`rail-i ${i === chapter ? "on" : ""}`} onClick={() => onJump(i)} data-cursor={c}>
            <span className="mono">{String(i + 1).padStart(2, "0")}</span>
            <i />
          </button>
        ))}
      </nav>

      <div className="readout-l mono dim">
        <span>{String(chapter + 1).padStart(2, "0")} / {String(CHAPTERS.length).padStart(2, "0")}</span>
        <span className="rbar"><i ref={bar as React.RefObject<HTMLElement>} style={{ transform: "scaleX(0)" }} /></span>
        <span>{CHAPTERS[chapter].toUpperCase()}</span>
      </div>
      <div className="readout-r mono dim">
        <span ref={xy}>0000 / 0000</span>
        <span ref={pct}>0%</span>
      </div>

      <div className="cursor" ref={cur} style={{ opacity: 0 }} aria-hidden="true"><span className="mono">{shown}</span></div>
    </>
  );
}
