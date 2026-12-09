import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, CornerDownLeft } from "lucide-react";
/** three.js is 120 kB gzipped. The plate paints first, the instrument drops in. */
const Instrument = lazy(() => import("../three/Instrument").then((m) => ({ default: m.Instrument })));
import { Magnetic } from "../components/Magnetic";
import { Film } from "../components/Film";
import { Console, CONSOLE_TOOLS, type ToolKey } from "../components/Console";
import { WORLDS } from "../lib/worlds";
import { ARTIFACTS, HERO_STATS, PLAN, USER } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { useReveal } from "../motion/useReveal";
import { prefersReduced } from "../motion/tokens";

const ROOMS = WORLDS.filter((w) => w.id !== "home");

/** what each room is holding right now — the index is a ledger, not a menu */
const STATE: Record<string, string> = {
  scout: "9 sources · 2 claims disputed",
  quill: "1 draft · 1,240 words",
  forge: "11 slides · rendering",
  kronos: "4h 11m of 5h 15m",
  study: "38 cards due · 12 overdue",
  atlas: "308 entries · 35 wired",
};

const ROLE: Record<string, string> = {
  scout: "Answers with receipts",
  quill: "Every register, one desk",
  forge: "Spec in, artifact out",
  kronos: "Plan against actual",
  study: "Keywords become notes",
  atlas: "Every technique in the repo",
};

const SKILLS_WIRED = 34;

export function Home() {
  const nav = useNavigate();
  const { play, portal } = useSound();
  const { push } = useToasts();
  const [node, setNode] = useState<number | null>(null);
  const [tool, setTool] = useState<ToolKey | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);

  useReveal([]);

  const active = node === null ? null : ROOMS[node];

  /* the plate answers the pointer: a hue shift, a tick, nothing that moves under it */
  const onNode = (i: number | null) => {
    setNode(i);
    if (i === null) return;
    play("hover");
    if (i >= 0) setNode(i);
  };

  /* one authored gesture for entering a room: the plate tips, the veil rises,
     the caption types out, then the route changes. */
  const enter = (route: string, name: string) => {
    if (leaving.current) return;
    leaving.current = true;
    portal(1);
    push(`${name} · opening`, "#d8b878");
    const el = root.current;
    if (!el || prefersReduced()) {
      window.setTimeout(() => nav(route), 160);
      return;
    }
    el.classList.add("is-leaving");
    window.setTimeout(() => nav(route), 520);
  };

  const now = useMemo(() => PLAN.find((p) => p.state === "now"), []);
  const next = useMemo(() => PLAN.find((p) => p.state === "next"), []);

  return (
    <div className="obs" ref={root}>
      <div className="obs__sky" aria-hidden="true" />

      <header className="obs__bar">
        <Link to="/" className="obs__mark" onMouseEnter={() => play("hover")}>
          Pantheon<span className="obs__mark-dot" />
        </Link>
        <p className="obs__bar-mid">
          {USER.program} · {USER.timezone.replace("_", " ")}
        </p>
        <div className="obs__bar-r">
          <button
            className="obs__kbd"
            onClick={() => { play("open"); window.dispatchEvent(new Event("pantheon:palette")); }}
            onMouseEnter={() => play("hover")}
          >
            <CornerDownLeft size={11} /> commands <kbd>⌘K</kbd>
          </button>
        </div>
      </header>

      {/* ── the plate ─────────────────────────────────────────── */}
      <section className="plate">
        <div className="plate__stage">
          <Suspense fallback={<div className="instrument instrument--wait" aria-hidden="true" />}>
            <Instrument onHover={onNode} />
          </Suspense>
        </div>

        <div className="plate__type">
          <h1 className="plate__title">
            <span className="plate__title-a">Observatory</span>
          </h1>
          <p className="plate__lede">
            Six rooms share one spine. Research becomes a draft, a draft becomes an artifact, an
            artifact becomes a deadline — and every technique used to do it is indexed.
          </p>

          <div className="plate__reg">
            <AnimatePresence mode="wait" initial={false}>
              {active ? (
                <motion.div
                  key={active.id}
                  className="reg"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="reg__n">
                    {String(ROOMS.findIndex((r) => r.id === active.id) + 1).padStart(2, "0")}
                  </span>
                  <span className="reg__name">{active.name}</span>
                  <span className="reg__role">{ROLE[active.id]}</span>
                  <Magnetic className="reg__go" onClick={() => enter(active.route, active.name)}>
                    Enter <ArrowRight size={13} />
                  </Magnetic>
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  className="reg reg--idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <span className="reg__hint">
                    Hover the instrument — each node is a room. Drag to turn it.
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <footer className="plate__cap">
          <span>
            FIG. 00 — <b>instrument of record</b> · armillary, six nodes, one per room
          </span>
          <span className="plate__cap-r">
            drag to turn · scroll to leave the plate
          </span>
        </footer>
      </section>

      {/* ── the index: rooms as ledger rows ───────────────────── */}
      <section className="index">
        <header className="sec">
          <h2 className="sec__t">The index</h2>
          <span className="sec__m">six rooms · every one of them is live</span>
        </header>

        <ol className="rows">
          {ROOMS.map((w, i) => (
            <li key={w.id} className="row" data-rv>
              <button
                className="row__hit"
                onClick={() => enter(w.route, w.name)}
                onMouseEnter={() => { play("tick"); }}
                aria-label={`Enter ${w.name} — ${ROLE[w.id]}`}
              >
                <span className="row__n">{String(i + 1).padStart(2, "0")}</span>
                <span className="row__name">{w.name}</span>
                <span className="row__role">{ROLE[w.id]}</span>
                <span className="row__state">{STATE[w.id]}</span>
                <span className="row__go">
                  <ArrowUpRight size={15} />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* ── tonight: a ledger, not cards ──────────────────────── */}
      <section className="tonight" data-rv>
        <header className="sec">
          <h2 className="sec__t">Tonight</h2>
          <span className="sec__m">tue 08 dec · 19:42 · asia/kolkata</span>
        </header>

        <div className="ledger">
          {HERO_STATS.map((s) => (
            <div key={s.label} className="ledger__cell">
              <span className="ledger__v">
                {s.value}
                {s.unit ? <small>{s.unit}</small> : null}
              </span>
              <span className="ledger__k">{s.label}</span>
              <span className="ledger__s">{s.sub}</span>
            </div>
          ))}
        </div>

        <div className="rail">
          <div className="rail__now">
            <span className="rail__k">in the room now</span>
            <b>{now?.title ?? "—"}</b>
            <span className="rail__s">
              {now ? `${now.actual} of ${now.planned} min` : ""} · {next ? `next ${next.time} — ${next.title}` : ""}
            </span>
          </div>
          <ol className="rail__list">
            {PLAN.map((p) => (
              <li key={p.time} className={`rail__i is-${p.state}`}>
                <span className="rail__t">{p.time}</span>
                <span className="rail__dot" />
                <span className="rail__x">{p.title}</span>
                <span className="rail__d">{p.actual || "—"}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── signal: the film ──────────────────────────────────── */}
      <section className="signal" data-rv>
        <header className="sec">
          <h2 className="sec__t">Signal</h2>
          <span className="sec__m">a sixteen-second study · rendered live, no video file</span>
        </header>

        <div className="signal__grid">
          <div className="signal__frame">
            <Film />
          </div>
          <div className="signal__notes">
            <p>
              Four shots, four rooms. It is drawn on a canvas at runtime — grain, scanlines, cut
              flashes — so it weighs nothing and always matches the palette you are standing in.
            </p>
            <ol>
              {[
                ["00:00", "Scout", "a field of light accepts a question"],
                ["00:04", "Quill", "lines land one at a time on paper"],
                ["00:08", "Forge", "a grid resolves into an artifact"],
                ["00:12", "Kronos", "the dial closes the day"],
              ].map(([t, room, line]) => (
                <li key={t}>
                  <span>{t}</span>
                  <b>{room}</b>
                  <em>{line}</em>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── the console: six new tools ────────────────────────── */}
      <section className="tools" data-rv>
        <header className="sec">
          <h2 className="sec__t">The console</h2>
          <span className="sec__m">six tools that work on the whole workspace</span>
        </header>
        <div className="tools__grid">
          {CONSOLE_TOOLS.map((t, i) => (
            <button
              key={t.id}
              className="tool"
              onClick={() => { setTool(t.id); play("open"); }}
              onMouseEnter={() => play("hover")}
            >
              <span className="tool__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="tool__name">{t.name}</span>
              <span className="tool__line">{t.line}</span>
              <ArrowRight size={14} className="tool__go" />
            </button>
          ))}
        </div>
      </section>

      <footer className="obs__foot">
        <p>
          Built from <b>{SKILLS_WIRED} of 308</b> techniques in this repository — every one of them
          readable in <Link to="/atlas">Atlas</Link>.
        </p>
        <p className="obs__foot-r">
          {ARTIFACTS.length} artifacts · {USER.institution}
        </p>
      </footer>

      <Console tool={tool} onClose={() => setTool(null)} />
      <div className="obs__veil" aria-hidden="true" />
    </div>
  );
}
