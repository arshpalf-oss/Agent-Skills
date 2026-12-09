import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Command, CornerRightDown, Inbox, Play, Sparkles } from "lucide-react";
/**
 * three.js is 120 kB gzipped — it should never sit between the visitor and the
 * first paint. The panel paints its own frame, then the orrery drops in.
 */
const Orrery = lazy(() => import("../three/Orrery").then((m) => ({ default: m.Orrery })));
import { ShaderBackdrop } from "../components/ShaderBackdrop";
import { CursorTrail } from "../components/CursorTrail";
import { Film } from "../components/Film";
import { Magnetic } from "../components/Magnetic";
import { Marquee } from "../components/Marquee";
import { SplitText } from "../components/SplitText";
import { Tilt } from "../components/Tilt";
import { TOOL_ICONS } from "../components/icons";
import { WORLDS, metaFor } from "../lib/worlds";
import type { World } from "../audio/SoundEngine";
import { HERO_STATS, PLAN, ARTIFACTS, INBOX } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { prefersReduced } from "../motion/tokens";
import { sound } from "../audio/SoundEngine";

const ICON_KEY: Record<string, string> = {
  home: "home",
  scout: "radar",
  quill: "pen",
  forge: "layers",
  kronos: "clock",
  study: "book",
  atlas: "grid",
};

const INTENT: { world: World; kw: string[]; verb: string }[] = [
  { world: "scout", kw: ["research", "source", "verify", "fact", "claim", "market", "debate", "cite", "counter"], verb: "opens a sourcing run" },
  { world: "quill", kw: ["write", "draft", "letter", "mail", "email", "note", "rewrite", "tone", "essay"], verb: "sets a blank sheet" },
  { world: "forge", kw: ["deck", "slide", "pptx", "pdf", "docx", "xlsx", "render", "presentation", "sheet"], verb: "loads the press" },
  { world: "kronos", kw: ["plan", "schedule", "remind", "task", "deadline", "slot", "time", "tomorrow", "close"], verb: "opens the day plan" },
  { world: "study", kw: ["lecture", "exam", "card", "course", "assignment", "revise", "revision", "keyword", "syllabus"], verb: "pins the specimen" },
  { world: "atlas", kw: ["skill", "technique", "look", "find", "browse", "index", "catalogue"], verb: "searches the index" },
];

const routeIntent = (q: string) => {
  const t = q.toLowerCase();
  if (!t.trim()) return null;
  let best: { world: World; verb: string; hits: number } | null = null;
  for (const row of INTENT) {
    const hits = row.kw.filter((k) => t.includes(k)).length;
    if (hits && (!best || hits > best.hits)) best = { world: row.world, verb: row.verb, hits };
  }
  return best;
};

/** the little material sample that lives inside each portal tile */
function TileArt({ id }: { id: string }) {
  if (id === "scout")
    return (
      <div className="h-mini h-mini--scout" aria-hidden="true">
        <span className="h-mini__label">proof field</span>
        <span className="word">Every<br /><i>claim</i></span>
        <span className="log" />
        <span className="moss" />
        <span className="h-mini__cap">7 sources · 5 claims</span>
      </div>
    );
  if (id === "quill")
    return (
      <div className="h-mini h-mini--quill" aria-hidden="true">
        <span className="h-mini__label">paper room</span>
        <span className="seal">❧</span>
        <span className="word">Instructions</span>
        <span className="rule" />
        <span className="h-mini__cap">pack 04 · formal</span>
      </div>
    );
  if (id === "forge")
    return (
      <div className="h-mini h-mini--forge" aria-hidden="true">
        <span className="h-mini__label">foundry</span>
        <span className="caps">Plate<br />out</span>
        <span className="bar" />
        <span className="h-mini__cap">11 plates · 41ms</span>
      </div>
    );
  if (id === "kronos")
    return (
      <div className="h-mini h-mini--kronos" aria-hidden="true">
        <span className="h-mini__label">chronograph</span>
        <span className="ring" />
        <span className="num">19<i>:</i>42</span>
        <span className="h-mini__cap">plan dashed · actual solid</span>
      </div>
    );
  if (id === "study")
    return (
      <div className="h-mini h-mini--study" aria-hidden="true">
        <span className="h-mini__label">seven widgets</span>
        <span className="pt pt1" />
        <span className="pt pt2" />
        <span className="pt pt3" />
        <span className="pt pt4" />
        <span className="num">24:13</span>
        <span className="dot" />
        <span className="h-mini__cap">one ultramarine accent</span>
      </div>
    );
  return (
    <div className="h-mini h-mini--atlas" aria-hidden="true">
      <span className="h-mini__label">index</span>
      <span className="slip">
        <b>Neoclassical<br />Ledger UI</b>
        <i>web design · 412 words</i>
      </span>
      <span className="h-mini__cap">308 entries</span>
    </div>
  );
}

export function Home() {
  const nav = useNavigate();
  const loc = useLocation();
  const { play } = useSound();
  const { push } = useToasts();
  const [q, setQ] = useState("");
  const [processing, setProcessing] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const filmRef = useRef<HTMLDivElement>(null);
  const tilesRef = useRef<HTMLDivElement>(null);

  // A real GSAP timeline: the six portal tiles land in a staggered wave the
  // first time the grid is seen. It animates `--ty` rather than `transform`, so
  // it never fights the tile's own tilt transform, and every path ends with the
  // tiles visible — the rooms must never be hidden.
  useEffect(() => {
    const box = tilesRef.current;
    if (!box) return;
    const tiles = Array.from(box.querySelectorAll<HTMLElement>(".h-tile"));
    if (!tiles.length || prefersReduced()) return;

    const arm = () => {
      tiles.forEach((t) => {
        t.style.setProperty("--ty", "30px");
        t.style.opacity = "0";
      });
    };
    const reveal = () => {
      tiles.forEach((t) => {
        t.style.removeProperty("--ty");
        t.style.opacity = "";
      });
    };
    arm();

    let tl: { play: () => void; kill: () => void } | null = null;
    let dead = false;
    const armTimeout = window.setTimeout(() => {
      if (!tl) reveal();
    }, 900);

    let seen = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen = true;
        io.disconnect();
        try {
          tl?.play();
        } catch {
          reveal();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(box);

    void import("gsap").then(({ default: gsap }) => {
      if (dead) return;
      window.clearTimeout(armTimeout);
      try {
        const line = gsap.timeline({ paused: true, onComplete: reveal });
        line.to(tiles, { opacity: 1, "--ty": "0px", duration: 0.7, ease: "power3.out", stagger: 0.06 });
        tl = line;
        if (seen) tl.play();
      } catch {
        reveal();
      }
    });

    return () => {
      dead = true;
      window.clearTimeout(armTimeout);
      io.disconnect();
      tl?.kill();
      reveal();
    };
  }, []);

  const hit = useMemo(() => routeIntent(q), [q]);
  const target = hit ? metaFor(hit.world) : null;

  const send = () => {
    if (!q.trim()) {
      window.dispatchEvent(new Event("pantheon:palette"));
      return;
    }
    if (!hit || !target) {
      play("error");
      push("no room claimed that — try “deck”, “sources”, “plan”", "#8b857c");
      return;
    }
    play("transfer");
    push(`${target.sigil} ${target.name} · ${hit.verb}`, target.portalInk);
    setProcessing(true);
    window.setTimeout(() => {
      setProcessing(false);
      setQ("");
      nav(target.route);
    }, 520);
  };

  const ticker = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    WORLDS.forEach((w) =>
      w.skills.forEach((s) => {
        if (!seen.has(s)) {
          seen.add(s);
          out.push(s);
        }
      }),
    );
    return out;
  }, []);

  return (
    <div className="hub">
      <ShaderBackdrop className="hub__bg" a="#120e26" b="#2b3168" c="#07070c" grain={0.055} speed={1} fps={30} />
      <CursorTrail ink="244,241,234" />

      <div className="hub__inner">
        <header className="hub__top">
          <div className="hub__brand">
            <span className="hub__word">Pantheon</span>
            <span className="hub__sub">personal intelligence os</span>
          </div>

          <nav className="seg" aria-label="Rooms">
            {WORLDS.map((w) => {
              const Icon = TOOL_ICONS[ICON_KEY[w.id]] ?? TOOL_ICONS.home;
              return (
                <Link
                  key={w.id}
                  to={w.route}
                  className={`seg__item ${loc.pathname === w.route ? "is-on" : ""}`}
                  aria-current={loc.pathname === w.route ? "location" : undefined}
                  onMouseEnter={() => sound.preview(w.id, "hover")}
                  onClick={() => sound.preview(w.id, "open")}
                >
                  <Icon size={12} strokeWidth={1.6} />
                  <span>{w.id === "home" ? "Hub" : w.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hub__right">
            <button
              className="hub__k"
              onClick={() => { play("click"); window.dispatchEvent(new Event("pantheon:palette")); }}
              onMouseEnter={() => play("hover")}
            >
              <Command size={9} /> K · command
            </button>
          </div>
        </header>

        {/* ── hero ─────────────────────────────────────── */}
        <section className="hub__hero">
          <div>
            <span className="hub__kick"><i />observatory · the hub</span>
            <h1 className="hub__title">
              <span className="line"><SplitText text="Six rooms," stagger={0.06} delay={0.1} /></span>
              <span className="line serif"><SplitText text="one spine." stagger={0.06} delay={0.28} /></span>
            </h1>
            <p className="hub__dek">
              Every room has its own type, palette, motion and instrument — and underneath, one
              artifact graph. A deck traces back to a claim; a claim traces back to a page.{" "}
              <b>Drag the orrery</b> to look around, then say what you need.
            </p>

            <div className={`hub__ask ${processing ? "is-sending" : ""}`}>
              <span className="prompt" aria-hidden="true">{target ? target.sigil : "›"}</span>
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); if (e.target.value.length % 3 === 0) play("type"); }}
                onKeyDown={(e) => { if (e.key === "Enter") send(); if (e.key === "Escape") setQ(""); }}
                placeholder="“make a deck from those sources”  ·  “plan tomorrow”  ·  “verify this claim”"
                aria-label="Route an intent to a room"
              />
              <span className="intent">
                {target ? <>→ {target.name}</> : q.trim() ? "reading intent…" : "no target yet"}
              </span>
              <button className="go" onClick={send} onMouseEnter={() => play("hover")} aria-label="Send">
                <ArrowUpRight size={13} />
              </button>
            </div>

            <div className="hub__ctas">
              <Magnetic strength={0.18} pull={8}>
                <button
                  className="hub__btn hub__btn--solid"
                  onClick={() => { play("open"); filmRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                  onMouseEnter={() => play("hover")}
                >
                  <Play size={9} /> watch the film
                </button>
              </Magnetic>
              <Magnetic strength={0.18} pull={8}>
                <Link className="hub__btn" to="/atlas" onClick={() => play("open")}>
                  <Sparkles size={9} /> 308 skills
                </Link>
              </Magnetic>
            </div>

            <div className="hub__stats">
              {HERO_STATS.map((s) => (
                <div key={s.label} className="hub__stat">
                  <b>
                    {s.value}
                    {"unit" in s && s.unit ? <small>{s.unit}</small> : null}
                  </b>
                  <span>{s.label}</span>
                  <i>{s.sub}</i>
                </div>
              ))}
            </div>
          </div>

          <div className="hub__orrery">
            <Suspense fallback={<div className="orrery orrery--wait" aria-hidden="true" />}>
              <Orrery onHover={setHovered} />
            </Suspense>
            <div className="hub__orrery__cap">
              <span>{hovered === null ? "drag to orbit · wheel to dolly" : <>target <b>{WORLDS[hovered]?.name}</b></>}</span>
              <span>7 nodes · one graph</span>
            </div>
          </div>
        </section>

        {/* ── film ─────────────────────────────────────── */}
        <div className="hub__sec" ref={filmRef}>
          <span>the film · <b>rendered live, not a file</b></span>
          <span>16s loop · 4 shots</span>
        </div>

        <section className="hub__film hub__defer">
          <Film />
          <div className="hub__film__side">
            <h3>A motion piece, drawn frame by frame in a canvas.</h3>
            <p>
              No footage and no video file: four shots, a cut flash, scanlines and grain, composed
              per frame. It pauses when you scroll away, when the tab hides, and it holds a still
              frame if you ask the system for reduced motion.
            </p>
            <div className="hub__film__meta">
              <span><i>01</i><b>the spine</b></span>
              <span><i>02</i><b>seven orbits</b></span>
              <span><i>03</i><b>the index</b></span>
              <span><i>04</i><b>the title</b></span>
            </div>
          </div>
        </section>

        {/* ── ticker ───────────────────────────────────── */}
        <div className="hub__band hub__defer" style={{ marginTop: 34 }}>
          <Marquee speed={46}>
            {ticker.map((s) => (
              <span key={s}>{s} <i>/</i></span>
            ))}
          </Marquee>
        </div>

        {/* ── portals ──────────────────────────────────── */}
        <div className="hub__sec">
          <span>the rooms · <b>materials differ on purpose</b></span>
          <span>hover a tile — it leans</span>
        </div>

        <div className="hub__tiles" ref={tilesRef}>
          {WORLDS.filter((w) => w.id !== "home").map((w, i) => (
            <Tilt
              key={w.id}
              className="h-tile"
              max={6}
              label={`Enter ${w.name}`}
              onEnter={() => sound.preview(w.id, "hover")}
              onClick={() => { sound.preview(w.id, "open"); nav(w.route); }}
            >
              <span className="h-tile__go">
                <ArrowUpRight size={11} />
              </span>
              <span className="tilt-inner">
                <span className={`h-tile__prev h-tile__prev--${w.id}`}>
                  <TileArt id={w.id} />
                </span>
                <span className="h-tile__meta">
                  <span className="h-tile__row">
                    <span className="h-tile__n">{String(i + 1).padStart(2, "0")}</span>
                    <span className="h-tile__name">{w.name}</span>
                    <span className="h-tile__kick">{w.kicker}</span>
                  </span>
                  <span className="h-tile__vibe">{w.vibe}</span>
                  <span className="h-tile__skills">
                    {w.skills.slice(0, 3).map((s) => (
                      <span key={s} className="h-tile__skill">{s}</span>
                    ))}
                  </span>
                </span>
              </span>
            </Tilt>
          ))}
        </div>

        {/* ── now · inbox · artifacts ───────────────────── */}
        <div className="hub__sec">
          <span>today · <em>the state of things</em></span>
          <span>live</span>
        </div>

        <div className="hub__panels hub__defer">
          <section className="hub__panel">
            <div className="hub__panel__h">
              <span>plan vs actual</span>
              <Link to="/kronos" className="hub__pill" onClick={() => play("open")}>
                kronos <CornerRightDown size={8} />
              </Link>
            </div>
            {PLAN.slice(0, 5).map((s) => (
              <div key={s.time} className="hub__row">
                <span className="hub__row__t">{s.state === "now" ? "● now" : s.time}</span>
                <span className={`hub__row__x ${s.state === "done" ? "is-done" : ""}`}>
                  <b>{s.title}</b>
                </span>
                <span className={`hub__row__v ${s.actual > s.planned && s.planned > 0 ? "is-over" : ""}`}>
                  {s.actual}m{s.planned ? ` / ${s.planned}m` : ""}
                </span>
              </div>
            ))}
          </section>

          <section className="hub__panel">
            <div className="hub__panel__h">
              <span><Inbox size={8} style={{ display: "inline", verticalAlign: "-1px" }} /> inbox · {INBOX.length}</span>
              <span className="hub__pill">unprocessed</span>
            </div>
            {INBOX.map((c) => {
              const w = metaFor(c.tool);
              return (
                <div key={c.title} className="hub__row hub__row--inbox">
                  <span className="hub__row__x">
                    <b>{c.title}</b>
                    <span className="hub__row__m">{c.meta}</span>
                  </span>
                  <button
                    className="hub__pill hub__pill--act"
                    onClick={() => { play("transfer"); push(`${w.sigil} filed to ${w.name}`, w.portalInk); }}
                    onMouseEnter={() => play("hover")}
                  >
                    file
                  </button>
                </div>
              );
            })}
            <p className="hub__note">
              Captures land here before they belong anywhere. Filing one writes a task in Kronos and
              links the artifact back to its source.
            </p>
          </section>

          <section className="hub__panel">
            <div className="hub__panel__h">
              <span>artifacts</span>
              <Link to="/scout" className="hub__pill" onClick={() => play("open")}>
                scout <CornerRightDown size={8} />
              </Link>
            </div>
            {ARTIFACTS.slice(0, 4).map((a) => (
              <div key={a.id} className="hub__row hub__row--art">
                <span className="hub__row__x">
                  <b>{a.title}</b>
                  <span className="hub__row__m">{a.kind}{a.derivedFrom ? ` · from ${a.derivedFrom}` : ""}</span>
                </span>
                <span className={`hub__pill is-${a.status}`}>{a.status}</span>
              </div>
            ))}
            <p className="hub__note">
              Everything links by <span style={{ color: "var(--dim)" }}>derived_from</span> — a deck
              traces to a claim, a claim to a source.
            </p>
          </section>
        </div>

        <footer className="hub__foot">
          <span>pantheon · single user · one artifact graph</span>
          <span>
            <Link to="/atlas" onClick={() => { play("open"); push("Atlas · 308 entries", "#e8dcc2"); }}>
              308 skills indexed →
            </Link>
          </span>
        </footer>
      </div>
    </div>
  );
}
