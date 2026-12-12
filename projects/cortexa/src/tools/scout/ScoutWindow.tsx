import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/instrument-sans";
import "./scout.css";
import { sfx } from "../../lib/audio";
import { quality } from "../../lib/quality";
import { reducedMotion } from "../../lib/motion";
import { TOOLS, type Tool } from "../../lib/tools";
import { Board } from "./Board";
import { DEMOS, lookup, type Mode, type Result } from "./data";
import { HeroCanvas, type Intro } from "./HeroCanvas";

type Props = { tool: Tool; onBack: () => void; onSwitch: (id: Tool["id"]) => void };
type Entry = { mode: Exclude<Mode, "history">; query: string };
const MODES: { id: Mode; label: string }[] = [
  { id: "ask", label: "Ask" },
  { id: "fact", label: "Fact-check" },
  { id: "debate", label: "Debate" },
  { id: "history", label: "History" },
];
const PLACEHOLDER: Record<Exclude<Mode, "history">, string> = {
  ask: "Ask a question and get sources",
  fact: "Paste a claim to check",
  debate: "Name a topic to argue both sides",
};
const KEY = "axiom-scout-history";

function loadHistory(): Entry[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Entry[]; } catch { return []; }
}

const H1A = "Every claim";
const H1B = "has a source.";

export function ScoutWindow({ tool, onBack, onSwitch }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLParagraphElement>(null);
  const intro = useRef<Intro>({ zoom: 1, pixel: 1 });
  const reduced = useMemo(() => reducedMotion(), []);
  const [view, setView] = useState<"hero" | "board">("hero");
  const [mode, setMode] = useState<Mode>("ask");
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [runId, setRunId] = useState(0);
  const [list, setList] = useState(false);
  const [toast, setToast] = useState("");
  const [history, setHistory] = useState<Entry[]>(loadHistory);
  const [narrow, setNarrow] = useState(innerWidth < 900);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const r = () => setNarrow(innerWidth < 900);
    window.addEventListener("resize", r);
    return () => window.removeEventListener("resize", r);
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Esc goes back to Axiom
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && (e.target as HTMLElement).tagName !== "INPUT") onBack(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onBack]);

  // intro: counter, zoom, un-pixelate, then the reveal sequence
  useEffect(() => {
    const el = root.current!;
    const fx = quality.tier() !== "low";
    const blur = (n: number) => (fx ? `blur(${n}px)` : "none");
    const ctx = gsap.context(() => {
      const cnt = { v: 0 };
      const paintCount = () => { if (count.current) count.current.firstChild!.textContent = String(Math.round(cnt.v)).padStart(2, "0"); };
      const reveal = (tl: gsap.core.Timeline, at: number) => {
        tl.fromTo(".sc-nav", { opacity: 0, filter: blur(8) }, { opacity: 1, filter: "blur(0px)", clearProps: "filter", duration: 0.5, ease: "power2.out" }, at)
          .fromTo(".sc-ch", { opacity: 0, filter: blur(18), xPercent: -30 }, { opacity: 1, filter: "blur(0px)", xPercent: 0, duration: 0.8, stagger: 0.035, ease: "power2.out", clearProps: "filter,transform" }, at + 0.3)
          .fromTo(".sc-in-1", { opacity: 0, filter: blur(10) }, { opacity: 1, filter: "blur(0px)", clearProps: "filter", duration: 0.6, ease: "power2.out" }, at + 1.1)
          .fromTo(".sc-in-2", { opacity: 0, filter: blur(10) }, { opacity: 1, filter: "blur(0px)", clearProps: "filter", duration: 0.6, ease: "power2.out" }, at + 1.5)
          .fromTo(".sc-in-3", { opacity: 0, filter: blur(10) }, { opacity: 1, filter: "blur(0px)", clearProps: "filter", duration: 0.6, ease: "power2.out" }, at + 1.7)
          .fromTo(".sc-in-4", { opacity: 0, filter: blur(10) }, { opacity: 1, filter: "blur(0px)", clearProps: "filter", duration: 0.6, ease: "power2.out" }, at + 1.85);
      };
      if (reduced) {
        gsap.set(".sc-count", { display: "none" });
        gsap.fromTo(".sc-nav,.sc-ch,.sc-in-1,.sc-in-2,.sc-in-3,.sc-in-4", { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power1.out" });
        return;
      }
      intro.current.zoom = 2.6; intro.current.pixel = 64;
      const slow = gsap.to(cnt, { v: 90, duration: 1.4, ease: "power1.out", onUpdate: paintCount });
      let go = false;
      void Promise.all([document.fonts.load('italic 400 1em "Instrument Serif"'), document.fonts.load('500 1em "Instrument Sans Variable"'), new Promise((r) => setTimeout(r, 900))]).catch(() => undefined).then(() => {
        if (go) return;
        go = true;
        slow.kill();
        const lg = { l: 6 };
        const tl = gsap.timeline();
        tl.to(cnt, { v: 100, duration: 0.8, ease: "power1.out", onUpdate: paintCount }, 0)
          .to(intro.current, { zoom: 1, duration: 0.9, ease: "expo.out" }, 0)
          .to(lg, { l: 0, duration: 1, ease: "none", onUpdate: () => (intro.current.pixel = 2 ** lg.l) }, 0)
          .to(".sc-count", { opacity: 0, duration: 0.4, ease: "power1.in" }, 0.85);
        reveal(tl, 1.0);
      });
      return () => { go = true; };
    }, el);
    return () => ctx.revert();
  }, [reduced]);

  // cursor disc
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const d = disc.current!;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = performance.now(), seen = false;
    const mv = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; if (!seen) { seen = true; x = tx; y = ty; d.style.opacity = "1"; } };
    const out = (e: MouseEvent) => { if (!e.relatedTarget) d.style.opacity = "0"; };
    const over = (e: MouseEvent) => { if (seen) d.style.opacity = "1"; void e; };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const k = 1 - 0.7 ** ((t - last) / 16.67); last = t;
      x += (tx - x) * k; y += (ty - y) * k;
      d.style.transform = `translate3d(${x - 20}px, ${y - 20}px, 0)`;
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", mv, { passive: true });
    window.addEventListener("mouseout", out);
    window.addEventListener("mouseover", over);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", mv); window.removeEventListener("mouseout", out); window.removeEventListener("mouseover", over); };
  }, []);

  const run = useCallback((m: Exclude<Mode, "history">, q: string) => {
    const text = q.trim();
    if (!text || busy) return;
    setBusy(true);
    setView("board");
    sfx.paper(true);
    const t = window.setTimeout(() => {
      const { result: r, exact } = lookup(m, text);
      setResult(r);
      setNote(exact ? "" : "No sample for that exact question yet. Showing the closest sample answer.");
      setRunId((n) => n + 1);
      setBusy(false);
      sfx.deal();
      setHistory((h) => {
        const next = [{ mode: m, query: exact ? r.query : text }, ...h.filter((e) => !(e.mode === m && e.query === text))].slice(0, 12);
        try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
        return next;
      });
    }, reduced ? 100 : 750);
    timers.current.push(t);
  }, [busy, reduced]);

  const pickMode = (m: Mode) => {
    sfx.toggle(true);
    setMode(m);
    setResult(null);
    setNote("");
    setView("board");
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== "history") run(mode, query);
  };
  const handoff = (id: "quill" | "forge" | "kronos") => {
    const t = TOOLS.find((x) => x.id === id)!;
    sfx.ping();
    setToast(`Sample only: nothing was sent. Opening ${t.name}.`);
    timers.current.push(window.setTimeout(() => { setToast(""); onSwitch(id); }, 1300));
  };

  const demoMode = mode === "history" ? null : mode;
  const showList = list || narrow;

  return (
    <div className="sc" ref={root}>
      <div className="sc-sky" aria-hidden="true" />
      <HeroCanvas intro={intro} run={view === "hero"} reduced={reduced} />

      <header className="sc-nav">
        <button className="sc-logo" onClick={() => { sfx.back(); setView("hero"); }} aria-label="Scout home"><span>Scout</span><i>{tool.n}</i></button>
        <nav className="sc-pill" aria-label="Scout modes">
          {MODES.map((m) => (
            <button key={m.id} className={view === "board" && mode === m.id ? "on" : ""} onClick={() => pickMode(m.id)}>{m.label}</button>
          ))}
        </nav>
        <button className="sc-menu" onClick={onBack}>← Axiom</button>
      </header>

      {view === "hero" && (
        <main className="sc-hero">
          <h1 aria-label={`${H1A} ${H1B}`}>
            <span className="sc-l1" aria-hidden="true">{[...H1A].map((c, i) => <span className="sc-ch" key={i}>{c}</span>)}</span>
            <span className="sc-l2" aria-hidden="true">{[...H1B].map((c, i) => <span className="sc-ch" key={i}>{c}</span>)}</span>
          </h1>
          <p className="sc-lead sc-in-1">Ask a question, check a claim, or prepare both sides of a debate. Every answer is pinned to the sources behind it.</p>
          <div className="sc-action sc-in-3">
            <p>Move your cursor over the case file to read what is written on it.</p>
            <button className="sc-cta" onClick={() => pickMode("ask")}>Start a search</button>
          </div>
          <div className="sc-bar sc-in-2"><span className="sc-circle" aria-hidden="true">↓</span><span>Case file, sample</span><span className="sc-grow" /><span className="sc-in-4">Sample data</span></div>
        </main>
      )}

      {view === "board" && (
        <main className="sc-wrap">
          <section className="sc-top">
            <p className="sc-kicker">{MODES.find((m) => m.id === mode)!.label}{mode !== "history" && <em> · sample answers only</em>}</p>
            {demoMode && (
              <>
                <form className="sc-ask" onSubmit={submit}>
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={PLACEHOLDER[demoMode]} aria-label="Query" onKeyDown={() => sfx.key()} />
                  <button className="sc-cta sm" type="submit" disabled={busy}>{busy ? "Searching" : mode === "fact" ? "Check" : mode === "debate" ? "Prepare" : "Search"}</button>
                </form>
                <div className="sc-demos">{DEMOS[demoMode].map((d) => <button key={d} onClick={() => { setQuery(d); run(demoMode, d); }}>{d}</button>)}</div>
              </>
            )}
          </section>

          {mode === "history" && (
            <section className="sc-hist">
              {(history.length ? history : []).concat((["ask", "fact", "debate"] as const).flatMap((m) => DEMOS[m].map((q) => ({ mode: m, query: q }))).filter((d) => !history.some((h) => h.query === d.query && h.mode === d.mode))).map((h, i) => (
                <button key={h.mode + h.query} className="sc-note" style={{ ["--r" as string]: `${((i * 37) % 7) - 3}deg` }} onClick={() => { setMode(h.mode); setQuery(h.query); run(h.mode, h.query); }}>
                  <span className="sc-chip">{MODES.find((m) => m.id === h.mode)!.label}</span>
                  <b>{h.query}</b>
                  <em>{history.some((x) => x.query === h.query && x.mode === h.mode) ? "Your search" : "Sample"}</em>
                </button>
              ))}
            </section>
          )}

          {busy && <div className="sc-busy" role="status"><i /><i /><i /><span>Searching sample sources</span></div>}
          {result && demoMode && !busy && (
            <section className="sc-result">
              <div className="sc-rhead">
                <h2>{result.headline}</h2>
                <div className="sc-tools">
                  {!narrow && <div className="sc-seg" role="group" aria-label="View"><button className={!list ? "on" : ""} onClick={() => { sfx.toggle(true); setList(false); }}>Map</button><button className={list ? "on" : ""} onClick={() => { sfx.toggle(false); setList(true); }}>List</button></div>}
                </div>
              </div>
              <p className="sc-banner">Sample answer. Nothing here was researched live.{note && ` ${note}`}</p>
              <Board result={result} runId={runId} list={showList} onHandoff={handoff} />
            </section>
          )}
        </main>
      )}

      <p className="sc-count" ref={count} aria-hidden="true"><span>00</span><small>%</small></p>
      <div className="sc-toast" role="status" data-on={toast ? "1" : "0"}>{toast}</div>
      <div className="sc-disc" ref={disc} aria-hidden="true" />
    </div>
  );
}

export default ScoutWindow;
