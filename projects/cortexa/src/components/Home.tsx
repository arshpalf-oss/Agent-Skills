import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Dashboard } from "./Dashboard";
import { Flow } from "./Flow";
import { CHAPTERS, Hud } from "./Hud";
import { chapterCmds, Palette, toolCmds } from "./Palette";
import { PREVIEWS } from "./Previews";
import { Terminal } from "./Terminal";
import { chapterProgress } from "../lib/conductor";
import { sfx } from "../lib/audio";
import { reducedMotion } from "../lib/motion";
import { quality } from "../lib/quality";
import { scrollStore } from "../lib/store";
import { Playground } from "./Playground";
import { FEATURES, FLOWS_TEXT, TOOLS, type Tool } from "../lib/tools";
import { createWorld, type World } from "../world/world";

gsap.registerPlugin(ScrollTrigger);

type Props = { sound: boolean; onToggleSound: () => void; onOpen: (t: Tool) => void; skipIntro: boolean };

const MANIFESTO = "One mind for research, writing, making, time and study. Five tools that hand work to each other, so nothing you learn gets lost.".split(" ");
const H1 = ["Five tools.", "One mind."];

export function Home({ sound, onToggleSound, onOpen, skipIntro }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const lenis = useRef<Lenis | null>(null);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const [chapter, setChapter] = useState(0);
  const [sel, setSel] = useState(0);
  const [cursorLabel, setCursorLabel] = useState("");
  const [palette, setPalette] = useState(false);
  const [energy, setEnergy] = useState(0.3);
  const openRef = useRef(onOpen);
  openRef.current = onOpen;
  const chRef = useRef(0);

  const openIdx = useCallback((i: number) => openRef.current(TOOLS[i]), []);
  const ping = useCallback(() => { world.current?.pulse(); sfx.ping(); }, []);
  const energize = useCallback((v: number) => { setEnergy(v); world.current?.setEnergy(v); sfx.setEnergy(v); }, []);
  const jump = useCallback((i: number) => {
    const el = root.current?.querySelectorAll<HTMLElement>("[data-ch]")[i];
    if (!el) return;
    const y = i === 0 ? 0 : el.offsetTop + el.offsetHeight * 0.5 - innerHeight * 0.5;
    if (lenis.current) lenis.current.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y });
  }, []);

  // world + scroll conductor
  useEffect(() => {
    const reduced = reducedMotion();
    const mobile = innerWidth < 900;
    const w = createWorld(canvas.current!, {
      reduced, mobile, tier: quality.tier(),
      labels: () => labels.current,
      onHover: (i) => { setCursorLabel(i >= 0 ? "Open" : ""); if (i >= 0) { setSel(i); sfx.node(i); } },
      onPick: (i) => openIdx(i),
    });
    world.current = w;
    const secs = Array.from(root.current!.querySelectorAll<HTMLElement>("[data-ch]"));
    const update = (y: number) => {
      const p = chapterProgress(secs, y);
      w.setProgress(p);
      const c = Math.min(secs.length - 1, Math.round(p));
      if (c !== chRef.current) { chRef.current = c; setChapter(c); sfx.chapter(); }
      const max = document.documentElement.scrollHeight - innerHeight;
      scrollStore.set(max > 0 ? y / max : 0);
    };
    let l: Lenis | null = null;
    let tick: ((t: number) => void) | null = null;
    if (!reduced) {
      l = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
      lenis.current = l;
      l.on("scroll", (e: { scroll: number }) => { ScrollTrigger.update(); update(e.scroll); });
      tick = (t) => l!.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    } else {
      const f = () => update(scrollY);
      window.addEventListener("scroll", f, { passive: true });
    }
    update(scrollY);
    return () => {
      if (tick) gsap.ticker.remove(tick);
      l?.destroy();
      lenis.current = null;
      w.dispose();
      world.current = null;
    };
  }, [openIdx]);

  // choreography
  useEffect(() => {
    const reduced = reducedMotion();
    const fx = quality.tier() !== "low";
    const B = (n: number) => (fx ? `blur(${n}px)` : "none");
    const ctx = gsap.context(() => {
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro
        .fromTo(".topbar", { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.7 }, 0.1)
        .fromTo(".ch", { opacity: 0, filter: B(16), xPercent: -30 }, { opacity: 1, filter: "blur(0px)", xPercent: 0, duration: 0.9, stagger: 0.035, clearProps: "filter,transform" }, 0.25)
        .fromTo(".h-in", { opacity: 0, y: 22, filter: B(8) }, { opacity: 1, y: 0, filter: "blur(0px)", clearProps: "filter", duration: 0.8, stagger: 0.09 }, 0.9)
        .fromTo(".word span", { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: 0.06, ease: "expo.out" }, 0.6)
        .fromTo(".rail, .readout-l, .readout-r", { opacity: 0 }, { opacity: 1, duration: 0.8 }, 1.4);
      if (skipIntro || reduced) intro.progress(1);
      if (reduced) { gsap.set("[data-reveal], .mw, .count", { clearProps: "all" }); return; }

      // hero: wordmark slides with scroll
      gsap.to(".word", { yPercent: -35, ease: "none", scrollTrigger: { trigger: ".s-hero", start: "top top", end: "bottom top", scrub: 1 } });
      gsap.to(".hero-copy", { yPercent: -18, opacity: 0.1, ease: "none", scrollTrigger: { trigger: ".s-hero", start: "top top", end: "bottom 30%", scrub: 1 } });

      // generic reveals
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.fromTo(el, { opacity: 0, y: 36, filter: B(8) }, { opacity: 1, y: 0, filter: "blur(0px)", clearProps: "filter", duration: 1, ease: "power4.out",
          scrollTrigger: { trigger: el, start: "top 86%", once: true } });
      });

      // manifesto: words light up as you scroll
      gsap.fromTo(".mw", { opacity: 0.12, filter: B(4) }, { opacity: 1, filter: "blur(0px)", stagger: 0.2, ease: "none",
        scrollTrigger: { trigger: ".s-man", start: "top 15%", end: "bottom 85%", scrub: 0.8 } });
      gsap.to(".man-num", { yPercent: -60, ease: "none", scrollTrigger: { trigger: ".s-man", start: "top bottom", end: "bottom top", scrub: 1 } });

      // constellation: scroll walks the camera through the five tools
      ScrollTrigger.create({ trigger: ".s-const", start: "top top", end: "bottom bottom", onUpdate: (s) => {
        const i = Math.min(4, Math.floor(s.progress * 5));
        setSel((p) => { if (p !== i && s.isActive) sfx.node(i); return i; });
      } });

      // tools: horizontal travel on a sticky stage
      const track = document.querySelector<HTMLElement>(".ttrack");
      const stage = document.querySelector<HTMLElement>(".s-tools");
      if (track && stage) {
        const size = () => { stage.style.height = `${track.scrollWidth - innerWidth + innerHeight}px`; };
        size();
        ScrollTrigger.addEventListener("refreshInit", size);
        gsap.to(track, { x: () => -(track.scrollWidth - innerWidth), ease: "none", scrollTrigger: { trigger: stage, start: "top top", end: "bottom bottom", scrub: 1, invalidateOnRefresh: true } });
        if (fx) gsap.utils.toArray<HTMLElement>(".tp-ghost").forEach((g) => gsap.fromTo(g, { xPercent: 12 }, { xPercent: -12, ease: "none", scrollTrigger: { trigger: stage, start: "top top", end: "bottom bottom", scrub: 1 } }));
        gsap.to(".tprog i", { scaleX: 1, ease: "none", scrollTrigger: { trigger: stage, start: "top top", end: "bottom bottom", scrub: true } });
      }

      // dashboard
      gsap.fromTo(".heat i", { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, stagger: { amount: 1.4, from: "start" }, ease: "power3.out", clearProps: "transform,scale,opacity", scrollTrigger: { trigger: ".heat", start: "top 85%", once: true } });
      gsap.fromTo(".tile", { opacity: 0, y: 40, clipPath: "inset(0 0 100% 0)" }, { opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)", duration: 1, stagger: 0.08, ease: "power4.out", clearProps: "clipPath", scrollTrigger: { trigger: ".dash", start: "top 85%", once: true } });
      gsap.utils.toArray<HTMLElement>(".count").forEach((el) => {
        const o = { v: 0 };
        gsap.to(o, { v: Number(el.dataset.to), duration: 2, ease: "power2.out", onUpdate: () => (el.textContent = String(Math.round(o.v))), scrollTrigger: { trigger: el, start: "top 90%", once: true } });
      });

      // flow: lines draw as you scroll
      gsap.set(".fl-p", { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.to(".fl-p", { strokeDashoffset: 0, stagger: 0.12, ease: "none", scrollTrigger: { trigger: ".s-flow", start: "top 60%", end: "center 45%", scrub: 1 } });
      gsap.from(".fn", { opacity: 0, scale: 0.6, transformOrigin: "50% 50%", stagger: 0.1, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: ".s-flow", start: "top 65%", once: true } });
      gsap.from(".fl-t", { opacity: 0, stagger: 0.1, scrollTrigger: { trigger: ".s-flow", start: "center 60%", once: true } });

      // terminal headline
      gsap.fromTo(".big-end span", { yPercent: 110 }, { yPercent: 0, stagger: 0.05, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: ".s-term", start: "top 70%", once: true } });
    }, root);
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("vis", e.isIntersecting)), { rootMargin: "0px" });
    document.querySelectorAll(".tp").forEach((el) => io.observe(el));
    const r = () => ScrollTrigger.refresh();
    document.fonts.ready.then(r);
    return () => { io.disconnect(); ctx.revert(); };
  }, [skipIntro]);

  // keyboard + drag to spin
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); return; }
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < 5 && !e.metaKey && !e.ctrlKey && !e.altKey) openIdx(i);
      if (e.key === " " && t === document.body) { e.preventDefault(); ping(); }
    };
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => (last = (e.target as HTMLElement).closest("button,a,input,[data-ui],canvas") ? null : { x: e.clientX, y: e.clientY });
    const move = (e: PointerEvent) => { if (last && e.buttons === 1) { world.current?.nudge(e.clientX - last.x, e.clientY - last.y); last = { x: e.clientX, y: e.clientY }; } };
    const up = () => (last = null);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [openIdx, ping]);

  useEffect(() => { world.current?.setFocus(sel); }, [sel]);

  const cmds = useMemo(() => [
    ...toolCmds(openIdx),
    ...chapterCmds(jump),
    { id: "ping", label: "Ping the core", hint: "space", run: ping },
    { id: "snd", label: sound ? "Turn sound off" : "Turn sound on", hint: "sound", run: onToggleSound },
  ], [openIdx, jump, ping, sound, onToggleSound]);

  const tool = TOOLS[sel];

  return (
    <div className="home" ref={root}>
      <canvas ref={canvas} className="world" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
            <Hud chapter={chapter} sound={sound} onSound={onToggleSound} onPalette={() => setPalette(true)} onJump={jump} cursorLabel={cursorLabel} />
      <Palette open={palette} onClose={() => setPalette(false)} cmds={cmds} />

      {TOOLS.map((t, i) => (
        <button key={t.id} ref={(el) => { labels.current[i] = el; }} className="nlabel" data-ui style={{ opacity: 0 }}
          onMouseEnter={() => { world.current?.setHover(i); setSel(i); sfx.node(i); }} onMouseLeave={() => world.current?.setHover(-1)}
          onFocus={() => world.current?.setHover(i)} onBlur={() => world.current?.setHover(-1)}
          onClick={() => openIdx(i)} data-cursor="Open">
          <span className="mono">{t.n}</span> {t.name}
        </button>
      ))}

      <main>
        {/* 01 hero */}
        <section className="s s-hero" data-ch>
          <div className="hero-copy">
            <div className="mono dim h-in">PERSONAL AI CONSOLE · FRONTEND PREVIEW</div>
            <h1 aria-label={H1.join(" ")}>
              {H1.map((l) => <span className="line" key={l} aria-hidden="true">{[...l].map((c, i) => <span className="ch" key={i}>{c === " " ? " " : c}</span>)}</span>)}
            </h1>
            <p className="lead h-in">Research, writing, making, time and study in one place. Pick a tool, or scroll.</p>
            <div className="chips h-in" data-ui>
              {TOOLS.map((t, i) => (
                <button key={t.id} className="chip" onMouseEnter={() => { world.current?.setCoreShape(i); sfx.node(i); }} onMouseLeave={() => world.current?.setCoreShape(-1)}
                  onFocus={() => world.current?.setCoreShape(i)} onBlur={() => world.current?.setCoreShape(-1)} onClick={() => openIdx(i)} data-cursor={`Open ${t.name}`}>
                  <span className="mono">{t.n}</span><b>{t.name}</b><em aria-hidden="true">↗</em>
                </button>
              ))}
            </div>
          </div>
          <div className="word" aria-hidden="true">{[..."AXIOM"].map((c, i) => <span key={i}>{c}</span>)}</div>
          <div className="cue mono dim h-in">SCROLL <i /></div>
          <div className="corner tl" /><div className="corner tr" /><div className="corner bl" /><div className="corner br" />
        </section>

        {/* 02 manifesto */}
        <section className="s s-man" data-ch>
          <div className="stick">
            <span className="mono dim man-label">02 / WHY</span>
            <p className="man-text">{MANIFESTO.map((w, i) => <span key={i} className="mw">{w} </span>)}</p>
            <span className="man-num" aria-hidden="true">5→1</span>
          </div>
        </section>

        {/* 03 constellation */}
        <section className="s s-const" data-ch>
          <div className="stick">
            <div className="sh"><span className="mono dim">03 / CONSTELLATION</span><span className="mono dim">hover an emblem · click to open</span></div>
            <div className="cpanel" data-ui key={tool.id}>
              <span className="mono big-n">{tool.n}</span>
              <h2>{tool.name}</h2>
              <p className="mono tag">{tool.tag.toUpperCase()}</p>
              <p className="cl">{tool.line}</p>
              <ul>{FEATURES[tool.id].map((f) => <li key={f}>{f}</li>)}</ul>
              <p className="mono dim flows">↳ {FLOWS_TEXT[tool.id]}</p>
              <button className="btn solid" onClick={() => openIdx(sel)} data-cursor="Open">Open {tool.name} ↗</button>
            </div>
            <div className="cticks" data-ui>
              {TOOLS.map((t, i) => <button key={t.id} className={i === sel ? "on" : ""} onClick={() => { setSel(i); sfx.node(i); }} aria-label={t.name}><i /></button>)}
            </div>
          </div>
        </section>

        {/* 04 tools */}
        <section className="s s-tools" data-ch>
          <div className="stick">
            <div className="thead"><span className="mono dim">04 / THE FIVE WINDOWS</span><span className="tprog"><i /></span></div>
            <div className="ttrack" data-ui>
              {TOOLS.map((t, i) => {
                const Pv = PREVIEWS[i];
                return (
                  <article className={`tp tp-${t.id}`} key={t.id}>
                    <span className="tp-ghost" aria-hidden="true">{t.name}</span>
                    <div className="tp-l">
                      <span className="mono dim">{t.n} / {t.tag.toUpperCase()}</span>
                      <h3>{t.name}</h3>
                      <ul>{FEATURES[t.id].map((f) => <li key={f}>{f}</li>)}</ul>
                      <button className="btn" onMouseEnter={() => sfx.node(i)} onClick={() => openIdx(i)} data-cursor="Open">Open {t.name} ↗</button>
                    </div>
                    <div className="tp-r"><Pv /></div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 05 dashboard */}
        <section className="s s-dash" data-ch>
          <div className="sh-big" data-reveal><span className="mono dim">05 / INSTRUMENTS</span><h2>A console you can play.</h2><p className="dim">Turn the dial, drag the heat map, tick a task. Numbers here are sample data until the tools are connected.</p></div>
          <Dashboard energy={energy} onEnergy={energize} onPing={ping} />
        </section>

        {/* 06 playground */}
        <section className="s s-play" data-ch>
          <Playground world={world} onPing={ping} />
        </section>

        {/* 07 flow */}
        <section className="s s-flow" data-ch>
          <div className="sh-big" data-reveal><span className="mono dim">07 / HAND-OFFS</span><h2>Work moves between tools.</h2><p className="dim">A fact from Scout becomes a draft in Quill and a deck in Forge. Lecture notes from Study feed Kronos reminders.</p></div>
          <Flow />
        </section>

        {/* 07 terminal */}
        <section className="s s-term" data-ch>
          <h2 className="big-end" aria-label="Say less.">{[..."Say less."].map((c, i) => <span key={i}>{c === " " ? " " : c}</span>)}</h2>
          <Terminal onOpen={openIdx} onPing={ping} onEnergy={energize} onSound={(on) => { if (on !== sound) onToggleSound(); }} onTop={() => jump(0)} />
          <footer className="mono dim foot"><span>AXIOM · FRONTEND PREVIEW</span><span>Ctrl K for commands · keys 1–5 open a tool</span></footer>
        </section>
      </main>
    </div>
  );
}

export { CHAPTERS };
