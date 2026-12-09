import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, CornerDownLeft } from "lucide-react";
import { Film } from "../components/Film";
import { Console, CONSOLE_TOOLS, type ToolKey } from "../components/Console";
import { Magnetic } from "../components/Magnetic";
import { Reticle } from "../components/Reticle";
import { WORLDS } from "../lib/worlds";
import { HERO_STATS, PLAN, USER } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { useReveal } from "../motion/useReveal";
import { prefersReduced } from "../motion/tokens";

/** three.js is 120 kB gzipped — the plate paints, then the instrument drops in */
const Instrument = lazy(() => import("../three/Instrument").then((m) => ({ default: m.Instrument })));

const ROOMS = WORLDS.filter((w) => w.id !== "home");

const ROLE: Record<string, string> = {
  scout: "Answers with receipts",
  quill: "Every register, one desk",
  forge: "Spec in, artifact out",
  kronos: "Plan against actual",
  study: "Keywords become notes",
  atlas: "Every technique in the repo",
};

const STATE: Record<string, string> = {
  scout: "9 sources · 2 claims disputed",
  quill: "1 draft · 1,240 words",
  forge: "11 slides · rendering",
  kronos: "4h 11m of 5h 15m",
  study: "38 cards due · 12 overdue",
  atlas: "308 entries · 35 wired",
};

const SHOTS: [string, string, string][] = [
  ["00:00", "Scout", "a field of light accepts a question"],
  ["00:04", "Quill", "lines land one at a time on paper"],
  ["00:08", "Forge", "a grid resolves into an artifact"],
  ["00:12", "Kronos", "the dial closes the day"],
];

export function Home() {
  const nav = useNavigate();
  const { play, portal } = useSound();
  const { push } = useToasts();
  const [hover, setHover] = useState<number | null>(null);
  const [tool, setTool] = useState<ToolKey | null>(null);
  const leaving = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  useReveal([]);

  /* scroll drives the hero: the type lifts and dissolves, the instrument recedes */
  const { scrollY } = useScroll();
  const heroLift = useTransform(scrollY, [0, 620], [0, -170]);
  const heroFade = useTransform(scrollY, [0, 420], [1, 0]);
  const cueFade = useTransform(scrollY, [0, 140], [1, 0]);
  const progress = useTransform(scrollY, (v) => {
    const max = typeof document === "undefined" ? 1 : document.body.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, v / max) : 0;
  });

  const active = hover === null ? null : ROOMS[hover];
  const now = useMemo(() => PLAN.find((p) => p.state === "now"), []);
  const next = useMemo(() => PLAN.find((p) => p.state === "next"), []);

  const onHover = (i: number | null) => {
    setHover(i);
    if (i !== null) play("hover");
  };

  const enter = (route: string, name: string) => {
    if (leaving.current) return;
    leaving.current = true;
    portal(1);
    push(`${name} · opening`, "#cfa96b");
    if (!root.current || prefersReduced()) {
      window.setTimeout(() => nav(route), 140);
      return;
    }
    root.current.classList.add("is-leaving");
    window.setTimeout(() => nav(route), 520);
  };

  return (
    <div className="cine" ref={root}>
      <Reticle />
      <motion.div className="cine__progress" style={{ scaleX: progress }} aria-hidden="true" />
      <div className="cine__grain" aria-hidden="true" />

      {/* ── 01 · the instrument ─────────────────────────────── */}
      <section className="hero">
        <div className="hero__stage">
          <Suspense fallback={<div className="hero__wait" aria-hidden="true" />}>
            <Instrument onHover={onHover} onEnter={(i) => enter(ROOMS[i].route, ROOMS[i].name)} />
          </Suspense>
        </div>
        <div className="hero__veil" aria-hidden="true" />

        <header className="hero__bar">
          <Link to="/" className="hero__mark" onMouseEnter={() => play("hover")}>
            Pantheon
          </Link>
          <span className="hero__bar-m">{USER.program} · {USER.timezone.replace("_", " ")}</span>
          <button
            className="hero__kbd"
            onClick={() => { play("open"); window.dispatchEvent(new Event("pantheon:palette")); }}
            onMouseEnter={() => play("hover")}
          >
            <CornerDownLeft size={12} /> commands <kbd>⌘K</kbd>
          </button>
        </header>

        <motion.div className="hero__title" style={{ y: heroLift, opacity: heroFade }}>
          <p className="hero__k">six rooms · one instrument</p>
          <h1>
            Observa<span>tory</span>
          </h1>
          <p className="hero__line">
            {active ? (
              <>
                <b>{active.name}</b> — {ROLE[active.id]}
              </>
            ) : (
              <>Hover a name to wake a room. Drag the instrument to turn the sky.</>
            )}
          </p>
          <div className="hero__cta">
            <Magnetic className="btn btn--brass" onClick={() => enter(active?.route ?? "/scout", active?.name ?? "Scout")}>
              {active ? `Enter ${active.name}` : "Enter the rooms"} <ArrowRight size={15} />
            </Magnetic>
            <button className="btn btn--ghost" onClick={() => document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth" })}>
              The six rooms <ArrowDown size={14} />
            </button>
          </div>
        </motion.div>

        <motion.div className="hero__cue" style={{ opacity: cueFade }}>
          <span>scroll</span>
          <i />
        </motion.div>

        <footer className="hero__cap">
          <span>FIG. 00 — instrument of record · armillary, six nodes</span>
          <span>drag to turn · scroll to leave the plate</span>
        </footer>
      </section>

      {/* ── 02 · the rooms, one plate each ──────────────────── */}
      <section className="rooms" id="rooms">
        <header className="sec">
          <h2>The rooms</h2>
          <span>six surfaces, six materials — none of them a dashboard</span>
        </header>

        <div className="rooms__grid">
          {ROOMS.map((w, i) => (
            <motion.button
              key={w.id}
              className={`room room--${w.id}`}
              data-rv
              onClick={() => enter(w.route, w.name)}
              onMouseEnter={() => { setHover(i); play("tick"); }}
              onMouseLeave={() => setHover(null)}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              aria-label={`Enter ${w.name} — ${ROLE[w.id]}`}
            >
              <span className={`room__art room__art--${w.id}`} aria-hidden="true">
                <i /><i /><i />
              </span>
              <span className="room__top">
                <span className="room__n">{String(i + 1).padStart(2, "0")}</span>
                <span className="room__state">{STATE[w.id]}</span>
              </span>
              <span className="room__name">{w.name}</span>
              <span className="room__role">{ROLE[w.id]}</span>
              <span className="room__go">
                enter <ArrowUpRight size={15} />
              </span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* ── 03 · signal: the film ───────────────────────────── */}
      <section className="signal">
        <div className="signal__film">
          <Film className="signal__canvas" />
        </div>
        <div className="signal__scrim" aria-hidden="true" />
        <div className="signal__body">
          <header className="sec sec--over">
            <h2>Signal</h2>
            <span>a sixteen-second study · drawn live, no video file</span>
          </header>
          <p className="signal__lede">
            Four shots, four rooms. It is drawn on a canvas at runtime — grain, scanlines, cut
            flashes — so it weighs nothing and always matches the palette you are standing in.
          </p>
          <ol className="signal__shots">
            {SHOTS.map(([t, room, line]) => (
              <li key={t}>
                <span>{t}</span>
                <b>{room}</b>
                <em>{line}</em>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── 04 · tonight, in one line ───────────────────────── */}
      <section className="tonight" data-rv>
        <header className="sec">
          <h2>Tonight</h2>
          <span>tue 08 dec · 19:42 · asia/kolkata</span>
        </header>
        <div className="tonight__row">
          {HERO_STATS.map((s) => (
            <div key={s.label} className="tonight__cell">
              <span className="tonight__v">
                {s.value}
                {s.unit ? <small>{s.unit}</small> : null}
              </span>
              <span className="tonight__k">{s.label}</span>
            </div>
          ))}
          <div className="tonight__cell tonight__cell--now">
            <span className="tonight__k">in the room now</span>
            <b>{now?.title ?? "—"}</b>
            <span className="tonight__s">{next ? `next ${next.time} — ${next.title}` : ""}</span>
          </div>
        </div>
      </section>

      {/* ── 05 · the console ────────────────────────────────── */}
      <section className="tools" data-rv>
        <header className="sec">
          <h2>The console</h2>
          <span>six tools that work on the whole workspace</span>
        </header>
        <div className="tools__grid">
          {CONSOLE_TOOLS.map((t, i) => (
            <motion.button
              key={t.id}
              className="tool"
              onClick={() => { setTool(t.id); play("open"); }}
              onMouseEnter={() => play("hover")}
              whileHover={{ backgroundColor: "rgba(207,169,107,0.06)" }}
            >
              <span className="tool__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="tool__name">{t.name}</span>
              <span className="tool__line">{t.line}</span>
              <ArrowRight size={15} className="tool__go" />
            </motion.button>
          ))}
        </div>
      </section>

      <footer className="cine__foot">
        <p>Built from <b>34 of 308</b> techniques in this repository — every one readable in <Link to="/atlas">Atlas</Link>.</p>
        <p className="cine__foot-r">{USER.institution}</p>
      </footer>

      <Console tool={tool} onClose={() => setTool(null)} />
    </div>
  );
}
