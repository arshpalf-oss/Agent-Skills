import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Dial } from "./Dial";
import { Meter } from "./Meter";
import { sfx } from "../lib/audio";
import { reducedMotion } from "../lib/motion";
import { TOOLS, type Tool } from "../lib/tools";
import { createCore, type Core } from "../three/core";

type Props = { sound: boolean; onToggleSound: () => void; onOpen: (t: Tool) => void; skipIntro: boolean };

const LINES = ["Five tools.", "One mind."];

export function Home({ sound, onToggleSound, onOpen, skipIntro }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const core = useRef<Core | null>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const [energy, setEnergy] = useState(0.3);
  const [hover, setHover] = useState(-1);
  const open = useRef(onOpen);
  open.current = onOpen;

  // 3D scene
  useEffect(() => {
    if (!canvas.current) return;
    core.current = createCore(canvas.current, reducedMotion());
    return () => {
      core.current?.dispose();
      core.current = null;
    };
  }, []);

  // intro: everything blurs in, in order
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
      tl.fromTo(".topbar", { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.6 }, 0.1)
        .fromTo(
          ".ch",
          { opacity: 0, filter: "blur(16px)", xPercent: -30 },
          { opacity: 1, filter: "blur(0px)", xPercent: 0, duration: 0.8, stagger: 0.035, clearProps: "filter,transform" },
          0.25,
        )
        .fromTo(".lead", { opacity: 0, y: 14, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, clearProps: "filter" }, 0.9)
        .fromTo(".row", { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.09 }, 1.0)
        .fromTo(".row-line", { scaleX: 0 }, { scaleX: 1, duration: 0.9, stagger: 0.09, ease: "expo.out" }, 1.0)
        .fromTo(".instr", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.1 }, 1.5)
        .fromTo(".hint", { opacity: 0 }, { opacity: 1, duration: 0.6 }, 1.9);
      if (skipIntro || reducedMotion()) tl.progress(1);
    }, root);
    return () => ctx.revert();
  }, [skipIntro]);

  // live clock
  useEffect(() => {
    const tick = () => {
      if (clock.current) clock.current.textContent = new Date().toLocaleTimeString("en-GB");
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // keys 1-5 open, drag the background to spin the core
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (i >= 0 && i < TOOLS.length && !e.metaKey && !e.ctrlKey) open.current(TOOLS[i]);
      if (e.key === " " && document.activeElement === document.body) {
        e.preventDefault();
        ping();
      }
    };
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      last = (e.target as HTMLElement).closest("button,a,.dial,.row") ? null : { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (last && e.buttons === 1) {
        core.current?.nudge(e.clientX - last.x, e.clientY - last.y);
        last = { x: e.clientX, y: e.clientY };
      }
    };
    const up = () => (last = null);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  const ping = () => {
    core.current?.pulse();
    sfx.ping();
  };

  const setE = (v: number) => {
    setEnergy(v);
    core.current?.setEnergy(v);
    sfx.setEnergy(v);
  };

  const enterRow = (i: number) => {
    setHover(i);
    core.current?.setShape(i);
    sfx.hover(i);
    core.current?.pulse();
  };
  const leaveRow = () => {
    setHover(-1);
    core.current?.setShape(-1);
  };

  return (
    <div className="home" ref={root}>
      <canvas ref={canvas} className="core" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      <header className="topbar">
        <span className="wordmark">AXIOM</span>
        <span className="mono dim status"><i className="dot" /> 5 TOOLS ONLINE</span>
        <div className="top-right">
          <span className="mono dim" ref={clock} />
          <button className={`switch ${sound ? "on" : ""}`} role="switch" aria-checked={sound} onClick={onToggleSound}>
            <span className="mono">SOUND</span>
            <span className="track"><span className="thumb" /></span>
          </button>
        </div>
      </header>

      <main className="panel">
        <h1 aria-label={LINES.join(" ")}>
          {LINES.map((l) => (
            <span className="line" key={l} aria-hidden="true">
              {[...l].map((c, i) => (
                <span className="ch" key={i}>{c === " " ? " " : c}</span>
              ))}
            </span>
          ))}
        </h1>
        <p className="lead">A personal console for research, writing, making, time and study. Pick a tool.</p>

        <nav className="list" aria-label="Tools">
          {TOOLS.map((t, i) => (
            <button
              key={t.id}
              className={`row ${hover === i ? "hot" : ""} ${hover >= 0 && hover !== i ? "cold" : ""}`}
              onMouseEnter={() => enterRow(i)}
              onFocus={() => enterRow(i)}
              onMouseLeave={leaveRow}
              onBlur={leaveRow}
              onClick={() => open.current(t)}
            >
              <i className="row-line" />
              <span className="mono n">{t.n}</span>
              <span className="name">{t.name}</span>
              <span className="desc">{t.line}</span>
              <span className="mono tag">{t.tag}</span>
              <span className="arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </nav>
      </main>

      <aside className="instruments">
        <div className="instr"><Dial value={energy} onChange={setE} /></div>
        <div className="instr"><Meter energy={energy} /></div>
        <div className="instr">
          <button className="key" onClick={ping}>
            <span className="mono">PING</span>
            <span className="mono dim">SPACE</span>
          </button>
        </div>
      </aside>

      <footer className="hint mono dim">
        <span>1–5 OPEN A TOOL</span>
        <span>DRAG TO SPIN THE CORE</span>
        <span>MOVE THE CURSOR THROUGH IT</span>
      </footer>
    </div>
  );
}
