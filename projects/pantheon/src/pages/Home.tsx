import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, Library, Volume2, VolumeX } from "lucide-react";
import { Film } from "../components/Film";
import { Orbit } from "../components/Orbit";
import { Marquee } from "../components/Marquee";
import { Rooms } from "../components/Rooms";
import { ToolDeck } from "../components/ToolDeck";
import { Vault } from "../components/Vault";
import { Console, type ToolKey } from "../components/Console";
import { Reticle } from "../components/Reticle";
import { Magnetic } from "../components/Magnetic";
import { WORLDS } from "../lib/worlds";
import { PLAN } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { EASE } from "../motion/tokens";
import { useReveal } from "../motion/useReveal";

const Instrument = lazy(() => import("../three/Instrument").then((m) => ({ default: m.Instrument })));

const WORD = "PANTHEON".split("");

const TICKER = [
  "deep-research",
  "neoclassical-ledger-ui",
  "procedural-film",
  "glass-dark-mode-clock",
  "3d-cloth-material",
  "scroll-progress-timeline",
  "documentary-brutalist-agency",
  "html-explainer-video",
  "book-serif-index",
  "ambient-section-particles",
  "number-details",
  "site-launch-checklist",
];

const TICKER_2 = ["research", "writing", "artifacts", "time", "study", "index", "verify", "publish"];

const STATS = [
  ["308", "techniques filed"],
  ["06", "rooms"],
  ["4h 11m", "focus today"],
  ["38", "cards due"],
];

const TOOL_ROUTE: Record<string, string> = {
  scout: "/scout",
  quill: "/quill",
  forge: "/forge",
  kronos: "/kronos",
  study: "/study",
  atlas: "/atlas",
};

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const hh = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const ss = String(now.getSeconds()).padStart(2, "0");
  return (
    <span className="clock">
      <b>{hh}</b>
      <i>{ss}</i>
      <em>IST</em>
    </span>
  );
}

export function Home() {
  const nav = useNavigate();
  const { play, portal, enabled, setEnabled } = useSound();
  const { push } = useToasts();
  const [tool, setTool] = useState<ToolKey | null>(null);
  const [closed, setClosed] = useState(false);
  const [hoverRow, setHoverRow] = useState<number | null>(null);
  const hero = useRef<HTMLDivElement>(null);

  useReveal([]);

  const { scrollYProgress, scrollY } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 26, restDelta: 0.001 });
  const heroType = useTransform(scrollY, [0, 700], [0, -190]);
  const heroFade = useTransform(scrollY, [0, 620], [1, 0]);
  const haloScale = useTransform(scrollY, [0, 700], [1, 1.35]);

  const enter = (route: string) => {
    portal();
    nav(route);
  };

  const jump = (id: string) => {
    play("whoosh");
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="obs">
      <Reticle />

      {/* scroll progress */}
      <motion.div className="obs__progress" style={{ scaleX: bar }} aria-hidden="true" />

      {/* ── 01 · the hero ─────────────────────────────────────── */}
      <section className="hero" ref={hero} id="top" aria-label="Pantheon observatory">
        <div className="hero__backdrop" aria-hidden="true">
          <motion.div className="hero__halo" style={{ scale: haloScale }} />
          <div className="hero__beams" />
          <div className="hero__grid" />
          <div className="hero__grain" />
        </div>

        <div className="hero__webgl" aria-hidden="true">
          <Suspense fallback={null}>
            <Instrument />
          </Suspense>
        </div>

        <div className="hero__orbit">
          <Orbit labels={["observatory", "six rooms"]} />
        </div>

        <motion.div className="hero__copy" style={{ y: heroType, opacity: heroFade }}>
          <motion.div
            className="hero__eyebrow"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: EASE.out }}
          >
            <span className="dot" /> personal intelligence os · est. 2026
            <span className="hero__sep">/</span>
            <Clock />
          </motion.div>

          <h1 className="hero__word" aria-label="Pantheon">
            {WORD.map((ch, i) => (
              <motion.span
                key={`${ch}-${i}`}
                initial={{ opacity: 0, y: "38%", rotateX: -55 }}
                animate={{ opacity: 1, y: "0%", rotateX: 0 }}
                transition={{ duration: 1.05, delay: 0.28 + i * 0.045, ease: [0.16, 1, 0.3, 1] }}
                className="hero__letter"
              >
                {ch}
              </motion.span>
            ))}
          </h1>

          <motion.p
            className="hero__tag"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.78, ease: EASE.out }}
          >
            <em>the observatory</em> — six rooms on one spine. Research that keeps its
            receipts, writing that keeps its voice, and a day that closes honestly.
          </motion.p>

          <motion.div
            className="hero__cta"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.94, ease: EASE.out }}
          >
            <Magnetic>
              <button
                type="button"
                className="btn btn--solid btn--lg"
                onClick={() => { play("click"); jump("rooms"); }}
                onPointerEnter={() => play("hover")}
              >
                Enter the observatory <ArrowDown size={14} />
              </button>
            </Magnetic>
            <Magnetic>
              <button
                type="button"
                className="btn btn--ghost btn--lg"
                onClick={() => { play("click"); jump("signal"); }}
                onPointerEnter={() => play("hover")}
              >
                Watch the reel <ArrowRight size={14} />
              </button>
            </Magnetic>
            <span className="hero__hint">
              <kbd>⌘</kbd>
              <kbd>K</kbd> everything
            </span>
          </motion.div>
        </motion.div>

        <motion.div
          className="hero__stats"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.12, ease: EASE.out }}
          style={{ opacity: heroFade }}
        >
          {STATS.map(([v, k]) => (
            <div className="stat" key={k}>
              <b>{v}</b>
              <span>{k}</span>
            </div>
          ))}
          <div className="stat stat--wide">
            <b>{PLAN.filter((p) => p.state === "done").length}/7</b>
            <span>blocks finished</span>
          </div>
        </motion.div>

        <div className="hero__cue" aria-hidden="true">
          <span />
          scroll
        </div>
      </section>

      {/* ── ticker ────────────────────────────────────────────── */}
      <div className="band">
        <Marquee items={TICKER} speed={58} onPick={() => jump("vault")} />
        <Marquee items={TICKER_2} reverse speed={74} className="band__two" />
      </div>

      {/* ── 01 · the six rooms ────────────────────────────────── */}
      <Rooms />

      {/* ── 02 · the reel ─────────────────────────────────────── */}
      <section className="signal" id="signal" aria-label="The reel">
        <div className="signal__head" data-rv>
          <div className="sec__eyebrow">
            <span className="sec__num">02</span>
            <span>the reel</span>
          </div>
          <h2 className="sec__title">
            Twenty seconds. <em>Four shots.</em>
          </h2>
          <p className="sec__lede">
            Drawn live at forty frames a second — no footage, nothing to buffer. Scrub
            the rail, jump a chapter, or just let it run.
          </p>
        </div>

        <div className="signal__frame" data-rv="scale">
          <Film className="signal__film" />
        </div>

        <div className="signal__foot">
          <span>shot on a canvas · 1920 × 1080 · 40 fps</span>
          <button type="button" className="btn btn--ghost" onClick={() => jump("tools")} onPointerEnter={() => play("hover")}>
            next: the console <ArrowDown size={13} />
          </button>
        </div>
      </section>

      {/* ── 03 · the console ──────────────────────────────────── */}
      <section className="tools" id="tools" aria-label="The console">
        <div className="sec__head" data-rv>
          <div className="sec__eyebrow">
            <span className="sec__num">03</span>
            <span>the console</span>
          </div>
          <h2 className="sec__title">
            Six objects, <em>always running.</em>
          </h2>
          <p className="sec__lede">
            Capture a thought before it goes, start a session that logs itself, or close
            the day without lying about it. Click any one — or press its number.
          </p>
        </div>

        <ToolDeck onOpen={setTool} />

        <p className="tools__hint">
          <kbd>1</kbd>–<kbd>6</kbd> open a tool · <kbd>⌘K</kbd> opens everything · <kbd>esc</kbd> closes
        </p>
      </section>

      {/* ── 04 · the vault ────────────────────────────────────── */}
      <section className="vaultsec" id="vault" aria-label="The vault">
        <div className="sec__head" data-rv>
          <div className="sec__eyebrow">
            <span className="sec__num">04</span>
            <span>the vault</span>
          </div>
          <h2 className="sec__title">
            Three hundred and eight <em>techniques.</em>
          </h2>
          <p className="sec__lede">
            Every skill in the repository, filed and searchable. The rooms run on these —
            the cloth, the bloom, the ledger rules, the film grain.
          </p>
        </div>
        <Vault />
      </section>

      {/* ── 05 · tonight ──────────────────────────────────────── */}
      <section className="tonight" id="tonight" aria-label="Tonight's ledger">
        <div className="tonight__head" data-rv>
          <div className="sec__eyebrow">
            <span className="sec__num">05</span>
            <span>the ledger</span>
          </div>
          <h2 className="sec__title">
            The day, <em>as it happened.</em>
          </h2>
        </div>

        <div className="tonight__body">
          <div className="ledger" data-rv>
            <div className="ledger__top">
              <span>block</span>
              <span>planned / actual</span>
            </div>
            {PLAN.map((p, i) => {
              const pct = Math.max(4, Math.min(100, (p.actual / Math.max(1, p.planned)) * 100));
              return (
                <button
                  type="button"
                  key={`${p.time}-${p.title}`}
                  className={`row row--${p.state} ${hoverRow === i ? "is-hot" : ""}`}
                  onPointerEnter={() => { setHoverRow(i); play("hover"); }}
                  onPointerLeave={() => setHoverRow(null)}
                  onClick={() => { const r = TOOL_ROUTE[p.tool]; if (r) enter(r); }}
                >
                  <span className="row__time">{p.time}</span>
                  <span className="row__title">{p.title}</span>
                  <span className="row__bar">
                    <i style={{ "--w": `${pct}%` } as React.CSSProperties} />
                  </span>
                  <span className="row__nums">
                    {p.planned}
                    <em>/</em>
                    {p.actual}
                    <small>m</small>
                  </span>
                  <ArrowUpRight className="row__go" size={13} />
                </button>
              );
            })}
          </div>

          <aside className="close" data-rv>
            <span className="close__k">close-out</span>
            <p className="close__lede">
              Four hours eleven of five hours fifteen planned. Two claims disputed in
              Scout, one deck still rendering in Forge.
            </p>
            <div className="close__meter">
              <span style={{ width: "79.6%" }} />
              <em>79.6%</em>
            </div>
            <button
              type="button"
              className={`btn ${closed ? "btn--ghost" : "btn--solid"} btn--lg`}
              onClick={() => {
                if (closed) return;
                setClosed(true);
                play("success");
                push("Day closed · 7 blocks reconciled", "#e7b972");
              }}
              onPointerEnter={() => play("hover")}
            >
              {closed ? "day closed" : "Close the day"}
              {!closed && <ArrowRight size={14} />}
            </button>
            <span className="close__meta">kronos keeps the record · 21:30</span>
          </aside>
        </div>
      </section>

      {/* ── foot ──────────────────────────────────────────────── */}
      <footer className="foot">
        <div className="foot__mark" aria-hidden="true">
          {"PANTHEON".split("").map((c, i) => (
            <span key={i} className="foot__ch">{c}</span>
          ))}
        </div>

        <div className="foot__row" data-rv>
          <div className="foot__rooms">
            {WORLDS.filter((w) => w.id !== "home").map((w) => (
              <button
                key={w.id}
                type="button"
                className="foot__room"
                onClick={() => enter(w.route)}
                onPointerEnter={() => play("hover")}
              >
                <i>{w.sigil}</i>
                {w.name}
              </button>
            ))}
          </div>

          <div className="foot__acts">
            <button type="button" className="pill" onClick={() => { toggleSound(); }} onPointerEnter={() => play("hover")}>
              {enabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              {enabled ? "sound on" : "sound off"}
            </button>
            <Link to="/atlas" className="pill" onPointerEnter={() => play("hover")}>
              <Library size={13} /> the archive
            </Link>
            <button type="button" className="pill" onClick={() => jump("top")}>
              back to the top ↑
            </button>
          </div>
        </div>

        <div className="foot__base">
          <span>© 2026 pantheon · built from 308 techniques</span>
          <span>framer motion · three.js · zero footage</span>
        </div>
      </footer>

      <Console tool={tool} onClose={() => setTool(null)} />
    </div>
  );

  function toggleSound() {
    setEnabled(!enabled);
    push(enabled ? "Sound off" : "Sound on", "#e7b972");
  }
}
