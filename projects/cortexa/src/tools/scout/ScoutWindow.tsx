import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/instrument-sans";
import "./scout.css";
import { sfx } from "../../lib/audio";
import { sendItem } from "../../lib/handoff";
import { quality } from "../../lib/quality";
import { aiReady, aiScout, useAI } from "../../lib/ai";
import { AIChip } from "../../components/AIChip";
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
const MODE_BLURB: Record<Exclude<Mode, "history">, { tag: string; text: string }> = {
  ask: { tag: "Sourced answers", text: "A question in, a short answer out, every sentence tied to a numbered source." },
  fact: { tag: "Verdict with proof", text: "Paste a claim. Get a stamped verdict and the sources for and against it." },
  debate: { tag: "Both sides", text: "Turn a topic into points for and against, each pinned to a source." },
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
  const aiState = useAI(); const ai = aiReady("scout", aiState); const abort = useRef<AbortController | null>(null);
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
  const played = useRef(false); // true once the first intro reveal has finished
  const viewRef = useRef(view);
  viewRef.current = view;
  const touch = useMemo(() => matchMedia("(hover: none)").matches, []);
  const [tidy, setTidy] = useState(0);
  const [qmode, setQmode] = useState<Exclude<Mode, "history">>("ask");
  const [qtext, setQtext] = useState("");

  useEffect(() => {
    const r = () => setNarrow(innerWidth < 900);
    window.addEventListener("resize", r);
    return () => window.removeEventListener("resize", r);
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Esc goes back to Axiom
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as HTMLElement).tagName === "INPUT") return;
      if (viewRef.current === "board") { sfx.back(); setView("hero"); root.current?.scrollTo(0, 0); } else onBack();
    };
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
          .fromTo(".sc-in-4", { opacity: 0, filter: blur(10) }, { opacity: 1, filter: "blur(0px)", clearProps: "filter", duration: 0.6, ease: "power2.out", onComplete: () => { played.current = true; } }, at + 1.85);
      };
      if (reduced) {
        gsap.set(".sc-count", { display: "none" });
        gsap.fromTo(".sc-nav,.sc-ch,.sc-in-1,.sc-in-2,.sc-in-3,.sc-in-4", { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power1.out" });
        played.current = true;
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

  // coming back to the home view: the hero is mounted fresh with its intro opacity at 0, so replay a short reveal
  useEffect(() => {
    if (view !== "hero" || !played.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".sc-ch", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.02, ease: "power3.out", clearProps: "transform" });
      gsap.fromTo(".sc-in-1,.sc-in-2,.sc-in-3,.sc-in-4,.sc-start", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "power2.out", delay: 0.25, clearProps: "transform" });
    }, root.current!);
    return () => ctx.revert();
  }, [view]);

  // the case file fades out as the home view scrolls into the start section
  useEffect(() => {
    const el = root.current!;
    const onScroll = () => {
      const cv = el.querySelector<HTMLElement>(".sc-hero-cv");
      if (cv) cv.style.opacity = String(Math.max(0, 1 - el.scrollTop / (innerHeight * 0.6)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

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
    const remember = (shown: string) => setHistory((h) => {
      const next = [{ mode: m, query: shown }, ...h.filter((e) => !(e.mode === m && e.query === shown))].slice(0, 12);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
      return next;
    });
    const sample = (prefix = "") => {
      const { result: r, exact } = lookup(m, text);
      setResult(r);
      setNote(prefix + (exact ? "" : "No sample for that exact question yet. Showing the closest sample answer."));
      setRunId((n) => n + 1); setBusy(false); sfx.deal(); remember(exact ? r.query : text);
    };
    if (aiReady("scout")) {
      abort.current?.abort(); const ac = new AbortController(); abort.current = ac;
      aiScout(m, text, ac.signal).then((r) => { setResult(r as Result); setNote(""); setRunId((n) => n + 1); setBusy(false); sfx.deal(); remember(text); })
        .catch((e: Error) => { if (ac.signal.aborted) { setBusy(false); return; } sample(`AI request failed (${e.message}). `); });
      return;
    }
    const t = window.setTimeout(() => sample(), reduced ? 100 : 750);
    timers.current.push(t);
  }, [busy, reduced]);

  const goHome = () => { sfx.back(); setView("hero"); root.current?.scrollTo(0, 0); };
  const open = (m: Exclude<Mode, "history">, q: string) => { setMode(m); setQuery(q); run(m, q); };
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
    if (id !== "kronos" && result) {
      const text = [result.headline, ...result.blocks.map((b) => `${b.label}${b.side ? ` (${b.side})` : ""}: ${b.parts.map((p) => (typeof p === "string" ? p : "")).join("").replace(/\s+/g, " ").trim()}`)].join("\n\n");
      sendItem({ from: "scout", to: id, title: result.query, body: text, sample: !result.live });
      setToast(`Sent to ${t.name}'s inbox.${result.live ? " Check the sources before you use it." : " This is sample content."} Opening ${t.name}.`);
    } else setToast(`Nothing was sent to Kronos from a search. Opening ${t.name}.`);
    timers.current.push(window.setTimeout(() => { setToast(""); onSwitch(id); }, 1300));
  };

  const demoMode = mode === "history" ? null : mode;
  const showList = list || narrow;

  return (
    <div className="sc" ref={root}>
      <div className="sc-sky" aria-hidden="true" />
      <HeroCanvas intro={intro} run={view === "hero"} reduced={reduced} />

      <header className="sc-nav">
        <button className="sc-logo" onClick={goHome} aria-label="Scout home"><span>Scout</span><i>{tool.n}</i></button>
        <nav className="sc-pill" aria-label="Scout modes">
          <button className={view === "hero" ? "on" : ""} onClick={goHome} aria-current={view === "hero" ? "page" : undefined}>Home</button>
          {MODES.map((m) => (
            <button key={m.id} className={view === "board" && mode === m.id ? "on" : ""} onClick={() => pickMode(m.id)} aria-current={view === "board" && mode === m.id ? "page" : undefined}>{m.label}</button>
          ))}
        </nav>
        <button className="sc-menu" onClick={onBack}>← Axiom</button>
        <AIChip task="scout" />
      </header>

      {view === "hero" && (
        <>
          <main className="sc-hero">
            <h1 aria-label={`${H1A} ${H1B}`}>
              <span className="sc-l1" aria-hidden="true">{[...H1A].map((c, i) => <span className="sc-ch" key={i}>{c}</span>)}</span>
              <span className="sc-l2" aria-hidden="true">{[...H1B].map((c, i) => <span className="sc-ch" key={i}>{c}</span>)}</span>
            </h1>
            <aside className="sc-lead sc-panel sc-in-1">
              <span className="sc-eyebrow"><i />Scout · research desk</span>
              <p>Ask a question, check a claim, or prepare both sides of a debate. Every answer is pinned to the sources behind it.</p>
              <ul className="sc-facts" aria-label="What Scout does">
                <li><b>4</b><span>modes</span></li>
                <li><b>1</b><span>board</span></li>
                <li><b>∞</b><span>sources linked</span></li>
              </ul>
              <div className="sc-chips" role="group" aria-label="Jump to a mode">
                {MODES.map((m) => <button key={m.id} onClick={() => pickMode(m.id)}>{m.label}</button>)}
              </div>
            </aside>
            <div className="sc-action sc-panel sc-in-3">
              <span className="sc-eyebrow"><i className="live" />Case file · {ai ? "live" : "sample"}</span>
              <p>{touch ? "The case file is open for reading. Pick a mode to start." : "Move your cursor over the case file to read what is written on it."}</p>
              <div className="sc-ctas">
                <button className="sc-cta" onClick={() => pickMode("ask")}>Start a search</button>
                <button className="sc-cta ghost" onClick={() => pickMode("fact")}>Check a claim</button>
              </div>
            </div>
            <div className="sc-bar sc-in-2">
              <button className="sc-down" onClick={() => root.current?.scrollTo({ top: innerHeight * 0.95, behavior: "smooth" })}><span className="sc-circle" aria-hidden="true">↓</span><span>Pick a way in</span></button>
              <span className="sc-grow" /><span className="sc-in-4">{ai ? "AI on" : "Sample data"}</span>
            </div>
          </main>

          <section className="sc-start" aria-labelledby="sc-start-h">
            <div className="sc-start-in">
              <div className="sc-start-head">
                <h2 id="sc-start-h">What do you want to do?</h2>
                <p>Type it here or open a mode. {ai ? "Answers come from your AI channel and the web search you set up. Check the sources." : "Answers are samples until you add an AI key in AI channels."}</p>
              </div>
              <form className="sc-quick" onSubmit={(e) => { e.preventDefault(); if (qtext.trim()) open(qmode, qtext); }}>
                <div className="sc-seg" role="group" aria-label="Mode">
                  {(["ask", "fact", "debate"] as const).map((m) => <button type="button" key={m} className={qmode === m ? "on" : ""} onClick={() => { sfx.toggle(true); setQmode(m); }}>{MODES.find((x) => x.id === m)!.label}</button>)}
                </div>
                <input value={qtext} onChange={(e) => setQtext(e.target.value)} placeholder={PLACEHOLDER[qmode]} aria-label="Query" onKeyDown={() => sfx.key()} />
                <button className="sc-cta sm" type="submit">Go</button>
              </form>
              <div className="sc-modes">
                {(["ask", "fact", "debate"] as const).map((m) => (
                  <article key={m} className="sc-mode">
                    <header><h3>{MODES.find((x) => x.id === m)!.label}</h3><span>{MODE_BLURB[m].tag}</span></header>
                    <p>{MODE_BLURB[m].text}</p>
                    <ul>{DEMOS[m].map((q) => <li key={q}><button onClick={() => open(m, q)}>{q}<i aria-hidden="true">→</i></button></li>)}</ul>
                    <button className="sc-open" onClick={() => pickMode(m)}>Open {MODES.find((x) => x.id === m)!.label} →</button>
                  </article>
                ))}
                <article className="sc-mode hist">
                  <header><h3>History</h3><span>Your searches</span></header>
                  <p>Pick up where you left off.</p>
                  <ul>
                    {history.slice(0, 3).map((h) => <li key={h.mode + h.query}><button onClick={() => open(h.mode, h.query)}>{h.query}<i aria-hidden="true">→</i></button></li>)}
                    {history.length === 0 && <li className="sc-none">Nothing yet. Run a search and it shows up here.</li>}
                  </ul>
                  <button className="sc-open" onClick={() => pickMode("history")}>Open History →</button>
                </article>
              </div>
            </div>
          </section>
        </>
      )}

      {view === "board" && (
        <main className="sc-wrap">
          <section className="sc-top">
            <div className="sc-crumb"><button onClick={goHome}>← Home</button><span aria-hidden="true">/</span><b>{MODES.find((m) => m.id === mode)!.label}</b></div>
            {demoMode && (
              <form className="sc-ask" onSubmit={submit}>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={PLACEHOLDER[demoMode]} aria-label="Query" onKeyDown={() => sfx.key()} />
                <button className="sc-cta sm" type="submit" disabled={busy}>{busy ? "Searching" : mode === "fact" ? "Check" : mode === "debate" ? "Prepare" : "Search"}</button>
              </form>
            )}
            {demoMode && result && <div className="sc-demos">{DEMOS[demoMode].map((d) => <button key={d} className={d === result.query ? "on" : ""} onClick={() => { setQuery(d); run(demoMode, d); }}>{d}</button>)}</div>}
          </section>

          {demoMode && !result && !busy && (
            <section className="sc-empty">
              <h2>{MODE_BLURB[demoMode].tag}</h2>
              <p>{MODE_BLURB[demoMode].text} Pick a sample to see how it works, or type your own above.</p>
              <div className="sc-picks">{DEMOS[demoMode].map((d, i) => <button key={d} className="sc-note" style={{ ["--r" as string]: `${i % 2 ? 2 : -2}deg` }} onClick={() => { setQuery(d); run(demoMode, d); }}><span className="sc-chip">Sample</span><b>{d}</b><em>Open →</em></button>)}</div>
            </section>
          )}

          {mode === "history" && (
            <section className="sc-hist">
              {history.length === 0 && <p className="sc-hint">No searches of your own yet. These samples are here to start with.</p>}
              {history.concat((["ask", "fact", "debate"] as const).flatMap((m) => DEMOS[m].map((q) => ({ mode: m, query: q }))).filter((d) => !history.some((h) => h.query === d.query && h.mode === d.mode))).map((h, i) => (
                <button key={h.mode + h.query} className="sc-note" style={{ ["--r" as string]: `${((i * 37) % 7) - 3}deg` }} onClick={() => open(h.mode, h.query)}>
                  <span className="sc-chip">{MODES.find((m) => m.id === h.mode)!.label}</span>
                  <b>{h.query}</b>
                  <em>{history.some((x) => x.query === h.query && x.mode === h.mode) ? "Your search" : "Sample"}</em>
                </button>
              ))}
            </section>
          )}

          {busy && <div className="sc-busy" role="status"><i /><i /><i /><span>{ai ? "Searching and reading sources" : "Searching sample sources"}</span></div>}
          {result && demoMode && !busy && (
            <section className="sc-result">
              <div className="sc-rhead">
                <div className="sc-rtitle">
                  <h2>{result.headline}</h2>
                  {result.live
                    ? <p className="sc-banner live">{result.live.unsourced ? "Unsourced answer from the model's own knowledge. " : "Live answer. "}{result.live.provider} · {result.live.model} · {(result.live.ms / 1000).toFixed(1)} s. AI can be wrong: open the sources before relying on this.{result.live.note && <small>{result.live.note}</small>}</p>
                    : <p className="sc-banner">Sample answer, not researched live.{note && ` ${note}`}</p>}
                </div>
                <div className="sc-tools">
                  {!narrow && !list && <button className="sc-tidy" onClick={() => { sfx.paper(false); setTidy((n) => n + 1); }}>Tidy up</button>}
                  {!narrow && <div className="sc-seg" role="group" aria-label="View"><button className={!list ? "on" : ""} onClick={() => { sfx.toggle(true); setList(false); }}>Map</button><button className={list ? "on" : ""} onClick={() => { sfx.toggle(false); setList(true); }}>List</button></div>}
                </div>
              </div>
              {!showList && <p className="sc-hint">Drag cards. Red strings link each claim to its source. Pin a source to lock it, or flip it for the excerpt.</p>}
              <Board result={result} runId={runId} tidy={tidy} list={showList} onHandoff={handoff} />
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
