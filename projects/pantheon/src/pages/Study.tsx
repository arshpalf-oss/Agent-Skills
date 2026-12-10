import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight, ArrowUpRight, Camera, Mic, Pause, Play, RotateCcw, Square,
} from "lucide-react";
import { CARDS, COURSES, GROUNDING, LECTURE, NOTE_LINES } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

const TILE = {
  hidden: { opacity: 0, y: 20 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.05 + i * 0.055, duration: 0.72, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

/** a counter that re-renders only its own span — the page never re-renders for it */
function CountUp({ to, ms = 1100, className }: { to: number; ms?: number; className?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const t = Math.min(1, (performance.now() - t0) / ms);
      setV(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <span className={className}>{v}</span>;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const DUE = 38;
const OVERDUE = 12;
const WEEK = [14, 22, 9, 26, 18, 11, 24];
const RING = 60;

export function Study() {
  const { play } = useSound();
  const { push } = useToasts();

  const [course, setCourse] = useState(0);
  const [ask, setAsk] = useState("");
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(25 * 60 - 47);
  const [focus, setFocus] = useState(false);
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const [draft, setDraft] = useState("");
  const [chips, setChips] = useState(LECTURE.keywords.slice(0, 5).map((k) => ({ ...k })));
  const [fresh, setFresh] = useState<string | null>(null);
  const [built, setBuilt] = useState(NOTE_LINES.length);
  const [flip, setFlip] = useState(false);
  const [card, setCard] = useState(0);
  const [rated, setRated] = useState<{ [k: number]: string }>({});

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setLeft((l) => (l <= 1 ? (setRunning(false), 0) : l - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!rec) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [rec]);

  const asked = () => {
    if (!ask.trim()) {
      play("error");
      push("ask the desk something first", "#2b36ff");
      return;
    }
    play("transfer");
    push(`desk · pulled ${4 + (ask.length % 5)} notes and 2 lectures for that`, "#2b36ff");
    setAsk("");
  };

  const stamp = () => {
    const t = draft.trim();
    if (!t) return;
    const at = `10:${String(24 + chips.length).padStart(2, "0")}`;
    setChips((c) => [...c, { text: t, t: at }]);
    setFresh(t);
    setDraft("");
    play("click");
    push(`keyword stamped · ${t}`, "#2b36ff");
    window.setTimeout(() => setFresh(null), 1400);
  };

  const rebuild = () => {
    play("click");
    setBuilt(0);
    NOTE_LINES.forEach((_, i) => {
      window.setTimeout(() => setBuilt(i + 1), 260 + i * 210);
    });
    window.setTimeout(() => {
      play("success");
      push("record rebuilt · 6 sourced, 2 inferred, anchors intact", "#2b36ff");
    }, 260 + NOTE_LINES.length * 210);
  };

  const rate = (label: string) => {
    setRated((r) => ({ ...r, [card]: label }));
    play("success");
    push(`card ${card + 1} · ${label} · next review scheduled`, "#2b36ff");
    setFlip(false);
    window.setTimeout(() => setCard((c) => (c + 1) % CARDS.length), 420);
  };

  const progress = 1 - left / (25 * 60);
  const ticked = Math.round(progress * RING);

  const checks: { label: string; on: boolean; meta: string }[] = [
    { label: "syllabus mapped", on: GROUNDING.syllabus, meta: "unit 4" },
    { label: "readings", on: false, meta: `${GROUNDING.readings.have}/${GROUNDING.readings.total}` },
    { label: "slides captured", on: GROUNDING.slides > 0, meta: String(GROUNDING.slides) },
    { label: "recall memo", on: GROUNDING.recallMemo, meta: "1:24" },
    { label: "board photos", on: GROUNDING.photos > 0, meta: String(GROUNDING.photos) },
    { label: "transcript", on: GROUNDING.transcript, meta: "none" },
  ];

  return (
    <div className={`pw-page ${focus ? "is-focus" : ""}`}>
      <div className="pw-wrap">
        <header className="pw-head">
          <div className="pw-brand">
            <b>Study Desk</b>
            <span>bba · semester 5</span>
          </div>
          <div className="pw-head__r">
            <span>tue 08 dec · 19:42</span>
            <span><b><CountUp to={DUE} /></b> cards due</span>
          </div>
        </header>

        {/* ── the ask band ────────────────────────────── */}
        <motion.section
          className="pw-band"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="pw-band__top">
            <div>
              <div className="pw-band__k">study desk · ask anything about your term</div>
              <h1 className="pw-band__t">
                What are we <em>studying</em> tonight?
              </h1>
            </div>
            <div className="pw-band__stat">
              <span><b><CountUp to={23} /></b>day streak</span>
              <span><b>4</b>courses</span>
            </div>
          </div>
          <div className="pw-glass">
            <input
              value={ask}
              onChange={(e) => { setAsk(e.target.value); if (e.target.value.length % 4 === 0) play("type"); }}
              onKeyDown={(e) => { if (e.key === "Enter") asked(); }}
              placeholder="Make a 20-question mock paper on channel conflict, or explain the margin stack…"
              aria-label="Ask the study desk"
            />
            <button className="pw-glass__go" onClick={asked} onMouseEnter={() => play("hover")} aria-label="Ask">
              <ArrowRight size={17} strokeWidth={1.8} />
            </button>
          </div>
        </motion.section>

        <div className="pw-tabs">
          {COURSES.map((c, i) => (
            <button
              key={c.code}
              className={`pw-tab ${i === course ? "is-on" : ""}`}
              onClick={() => { setCourse(i); play("tick"); }}
              onMouseEnter={() => play("hover")}
            >
              {c.code} · {c.name.split(" ")[0]}
            </button>
          ))}
        </div>

        {/* ── widgets ─────────────────────────────────── */}
        <div className="pw-grid">
          {/* 1 · lecture */}
          <motion.div className="pw-tile pw-tile--2" variants={TILE} initial="hidden" animate="show" custom={0}>
            <div className="pw-label">
              <i />lecture · {LECTURE.course}
              <span className="pw-label__r">{LECTURE.room} · {LECTURE.date}</span>
            </div>
            <div className="pw-lec__t">{LECTURE.topic}</div>
            <div className="pw-lec__row">
              <span className="pw-live"><i />{rec ? "capturing" : "live"}</span>
              09:00–10:30 · lecture 14
              <span>·</span>
              {chips.length} keywords
            </div>
            <div className="pw-capture">
              <button
                className="pw-mini"
                onClick={() => { play("tick"); push("board photo added · OCR 412 chars", "#2b36ff"); }}
                onMouseEnter={() => play("hover")}
              >
                <Camera size={10} /> photo · 3
              </button>
              <button
                className={`pw-mini ${rec ? "is-live" : ""}`}
                onClick={() => {
                  if (!rec) { setRec(true); setSecs(0); play("open"); push("recall memo · speak for 90 seconds", "#2b36ff"); }
                  else { setRec(false); play("success"); push(`memo saved · ${mmss(secs)} · 6 topics detected`, "#2b36ff"); }
                }}
                onMouseEnter={() => play("hover")}
              >
                {rec ? <Square size={9} /> : <Mic size={10} />}
                {rec ? `rec ${mmss(secs)}` : "memo 1:24"}
              </button>
              <div className="pw-wave" aria-hidden="true">
                {Array.from({ length: 24 }).map((_, i) => (
                  <motion.i
                    key={i}
                    initial={false}
                    animate={{ scaleY: rec ? 0.3 + ((i * 7) % 10) / 10 : 0.12 + ((i * 5) % 8) / 20 }}
                    transition={
                      rec
                        ? { duration: 0.5 + (i % 4) * 0.1, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }
                        : { duration: 0.3 }
                    }
                    style={{ opacity: rec ? 0.9 : 0.22 }}
                  />
                ))}
              </div>
            </div>
          </motion.div>

          {/* 2 · focus timer */}
          <motion.div className="pw-tile" variants={TILE} initial="hidden" animate="show" custom={1} data-keep>
            <div className="pw-label"><i />focus timer<span className="pw-label__r">{running ? "running" : "paused"}</span></div>
            <div className="pw-timer">
              <div className="pw-timer__dial">
                <svg viewBox="0 0 120 120" width="116" height="116" aria-hidden="true">
                  {Array.from({ length: RING }).map((_, i) => {
                    const a = (i / RING) * Math.PI * 2 - Math.PI / 2;
                    const r1 = 50;
                    const r2 = 56;
                    return (
                      <line
                        key={i}
                        x1={60 + Math.cos(a) * r1}
                        y1={60 + Math.sin(a) * r1}
                        x2={60 + Math.cos(a) * r2}
                        y2={60 + Math.sin(a) * r2}
                        stroke={i < ticked ? "#2b36ff" : "#dfdbd3"}
                        strokeWidth={1.7}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </svg>
                <span>{mmss(left)}</span>
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <button
                  className="pw-mini"
                  onClick={() => { setRunning((r) => !r); play("click"); }}
                  onMouseEnter={() => play("hover")}
                >
                  {running ? <Pause size={9} /> : <Play size={9} />}
                  {running ? "pause" : "start"}
                </button>
                <button
                  className="pw-mini"
                  onClick={() => { setLeft(25 * 60); setRunning(false); play("tick"); }}
                  onMouseEnter={() => play("hover")}
                  aria-label="Reset timer"
                >
                  <RotateCcw size={9} />
                </button>
              </div>
            </div>
          </motion.div>

          {/* 3 · cards */}
          <motion.div className="pw-tile" variants={TILE} initial="hidden" animate="show" custom={2}>
            <div className="pw-label"><i />cards due<span className="pw-label__r">fsrs</span></div>
            <div className="pw-num"><CountUp to={DUE} /><small>cards</small></div>
            <div className="pw-sub">{OVERDUE} overdue · {CARDS.length} float</div>
            <div className="pw-bars">
              {WEEK.map((v, i) => (
                <i key={i} className={i === WEEK.length - 1 ? "is-on" : "is-dim"} style={{ height: `${18 + v * 1.6}px` }} />
              ))}
            </div>
          </motion.div>

          {/* 4 · deadline */}
          <motion.div className="pw-tile" variants={TILE} initial="hidden" animate="show" custom={3}>
            <div className="pw-label"><i />next deadline<span className="pw-label__r">dec 12</span></div>
            <div className="pw-num">T–4</div>
            <div className="pw-sub">assignment · 1,240 of 2,000 words</div>
            <svg viewBox="0 0 100 56" width="100%" height="56" style={{ marginTop: "auto" }} aria-hidden="true">
              <path d="M6 50 A 44 44 0 0 1 94 50" fill="none" stroke="#e8e5de" strokeWidth={3.5} strokeLinecap="round" />
              <path
                d="M6 50 A 44 44 0 0 1 94 50"
                fill="none"
                stroke="#2b36ff"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeDasharray="138.2"
                strokeDashoffset={138.2 - 138.2 * 0.62}
              />
            </svg>
            <div className="pw-sub" style={{ marginTop: 4 }}>62% drafted · rubric mapped</div>
          </motion.div>

          {/* 5 · focus mode */}
          <motion.div
            className={`pw-tile pw-tile--dark ${focus ? "is-on" : ""}`}
            variants={TILE}
            initial="hidden"
            animate="show"
            custom={4}
          >
            <div className="pw-label"><i />focus<span className="pw-label__r">{focus ? "deep work" : "off"}</span></div>
            <button
              className={`pw-switch ${focus ? "is-on" : ""}`}
              onClick={() => {
                setFocus((f) => !f);
                play(focus ? "close" : "open");
                push(focus ? "focus off · other widgets back" : "focus on · notifications muted for 25 min", "#2b36ff");
              }}
              onMouseEnter={() => play("hover")}
              aria-pressed={focus}
              aria-label="Toggle focus mode"
            >
              <i />
            </button>
            <div className="pw-dark__t">{focus ? "Deep work." : "Shallow work."}</div>
            <div className="pw-dark__s">{focus ? `00:${String(secs % 60).padStart(2, "0")} elapsed · 0 apps open` : "tap the switch to dim the room"}</div>
          </motion.div>

          {/* 6 · keywords */}
          <motion.div className="pw-tile" variants={TILE} initial="hidden" animate="show" custom={5}>
            <div className="pw-label"><i />keywords<span className="pw-label__r">{chips.length} stamped</span></div>
            <div className="pw-chips">
              {chips.slice(-9).map((k) => (
                <span key={`${k.text}-${k.t}`} className={`pw-chip ${fresh === k.text ? "is-new" : ""}`}>
                  {k.text}<u>{k.t}</u>
                </span>
              ))}
            </div>
            <div className="pw-stamp">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") stamp(); }}
                placeholder="stamp a keyword…"
                aria-label="Stamp a keyword"
              />
              <button onClick={stamp} onMouseEnter={() => play("hover")} aria-label="Stamp">
                <ArrowRight size={13} strokeWidth={2} />
              </button>
            </div>
          </motion.div>

          {/* 7 · field record */}
          <motion.div className="pw-tile pw-tile--2" variants={TILE} initial="hidden" animate="show" custom={6}>
            <div className="pw-label">
              <i />field record · {LECTURE.topic.split(" ").slice(0, 3).join(" ")}
              <button
                className="pw-mini"
                style={{ marginLeft: "auto", padding: "4px 9px" }}
                onClick={rebuild}
                onMouseEnter={() => play("hover")}
              >
                <RotateCcw size={9} /> rebuild
              </button>
            </div>
            <div className="pw-rec">
              {NOTE_LINES.slice(0, 5).map((n, i) => {
                const ghost = i >= built;
                const [a, b] = n.bold ? n.text.split(n.bold) : [n.text, ""];
                return (
                  <div key={n.text} className={`pw-line ${ghost ? "is-ghost" : ""}`}>
                    <span className={`pw-line__a ${n.kind === "inf" ? "is-inf" : ""}`}>{n.anchor}</span>
                    <span>
                      {a}
                      {n.bold && <b>{n.bold}</b>}
                      {b}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="pw-sub" style={{ marginTop: 10 }}>
              {built}/{NOTE_LINES.length} lines · every line keeps its anchor · inferred lines are marked, not hidden
            </div>
          </motion.div>

          {/* 8 · card */}
          <motion.div className="pw-tile" variants={TILE} initial="hidden" animate="show" custom={7}>
            <div className="pw-label"><i />review<span className="pw-label__r">{card + 1}/{CARDS.length}</span></div>
            <button
              className={`pw-card ${flip ? "is-flip" : ""}`}
              onClick={() => { setFlip((f) => !f); play("click"); }}
              onMouseEnter={() => play("hover")}
            >
              <span className="pw-card__in">
                <span className="pw-card__f">{CARDS[card].front}</span>
                <span className="pw-card__b">{CARDS[card].back}</span>
              </span>
            </button>
            <div className="pw-rates">
              {["again", "hard", "good", "easy"].map((r) => (
                <button key={r} className="pw-rate" onClick={() => rate(r)} onMouseEnter={() => play("hover")}>
                  {rated[card] === r ? "✓" : r}
                </button>
              ))}
            </div>
          </motion.div>

          {/* 9 · week */}
          <motion.div className="pw-tile" variants={TILE} initial="hidden" animate="show" custom={8}>
            <div className="pw-label"><i />this week<span className="pw-label__r">sessions</span></div>
            <div className="pw-num"><CountUp to={23} /><small>day streak</small></div>
            <div className="pw-sub">6h 40m · {COURSES[course].lectures} lectures logged</div>
            <div className="pw-bars" style={{ height: 44 }}>
              {WEEK.map((v, i) => (
                <i key={i} className={i === 3 ? "is-on" : "is-dim"} style={{ height: `${10 + v * 1.4}px` }} />
              ))}
            </div>
          </motion.div>

          {/* 10 · grounding */}
          <motion.div className="pw-tile" variants={TILE} initial="hidden" animate="show" custom={9}>
            <div className="pw-label"><i />grounding<span className="pw-label__r">{Math.round(COURSES[course].grounding * 100)}%</span></div>
            <div className="pw-checks">
              {checks.map((c) => (
                <div key={c.label} className={`pw-check ${c.on ? "is-on" : ""}`}>
                  <i>✓</i>
                  {c.label}
                  <span>{c.meta}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        <footer className="pw-foot">
          <span>study desk · lecture 14 · {LECTURE.course} · audio never leaves the device</span>
          <div className="pw-ports">
            <button className="pw-port" onClick={() => { play("transfer"); push("note → Forge · pdf, 4 pages", "#2b36ff"); }} onMouseEnter={() => play("hover")}>
              pdf via forge <ArrowUpRight size={10} />
            </button>
            <button className="pw-port" onClick={() => { play("transfer"); push("38 cards → Kronos · slotted at 20:00", "#2b36ff"); }} onMouseEnter={() => play("hover")}>
              cards → kronos <ArrowUpRight size={10} />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
