import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Inbox as InboxIcon,
  Mic,
  Plus,
  Sparkles,
  StickyNote,
  TrendingUp,
} from "lucide-react";
import { Constellation } from "../components/Constellation";
import { Chip, Meter, Micro, Panel, Sparkline, Stat } from "../components/Bits";
import { TOOL_ICONS } from "../components/icons";
import {
  ARTIFACTS,
  FOCUS_SPARK,
  HERO_STATS,
  INBOX,
  KRONOS_PATTERNS,
  PLAN,
  TOOLS,
  USER,
  toolById,
} from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

const rise = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const greeting = () => {
  const h = 19;
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

export function Home() {
  const { play } = useSound();
  const { push } = useToasts();
  const [capture, setCapture] = useState("");

  const submitCapture = () => {
    if (!capture.trim()) {
      play("error");
      return;
    }
    play("success");
    push(`Captured → Inbox: “${capture.slice(0, 42)}${capture.length > 42 ? "…" : ""}”`, "#8ce99a");
    setCapture("");
  };

  return (
    <div className="page" data-tool="home">
      {/* ── hero ─────────────────────────────────────────────── */}
      <motion.section
        className="home-hero corners"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <i aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </i>

        <div className="home-hero__copy">
          <div className="kicker">
            <span className="kicker__dot" />
            Tuesday · 08 Dec 2026 · Week 12 · Day 08 of term
          </div>

          <h1 className="hero-greet">
            {greeting()}, <em>{USER.short}.</em>
            <br />
            Three things moved while you were away.
          </h1>

          <p style={{ color: "var(--ink-dim)", fontSize: 13, maxWidth: "46ch", marginTop: 4 }}>
            Scout verified a research artifact, Study Desk anchored 22 of 24 note lines to sources,
            and Kronos flagged 62 unlogged minutes this afternoon. Nothing is waiting on a prompt.
          </p>

          <div className="row gap-6 wrap" style={{ marginTop: 18 }}>
            <Chip tone="accent" accent="#7fe3ff">
              1 verified artifact
            </Chip>
            <Chip tone="warn">2 disputed claims</Chip>
            <Chip tone="ok">38 cards due</Chip>
            <Chip>T-4 · assignment</Chip>
          </div>

          <div className="hero-stats">
            {HERO_STATS.map((s, i) => (
              <motion.div
                key={s.label}
                className="hero-stat"
                custom={i + 2}
                variants={rise}
                initial="hidden"
                animate="show"
              >
                <Stat label={s.label} value={s.value} unit={s.unit} sub={s.sub} />
              </motion.div>
            ))}
          </div>
        </div>

        <div className="home-hero__stage">
          <Constellation />
          <div
            className="panel"
            style={{
              position: "absolute",
              left: 18,
              bottom: 22,
              padding: "9px 12px",
              maxWidth: 210,
              background: "rgba(10,10,14,0.66)",
              zIndex: 3,
            }}
          >
            <Micro>Orbital view</Micro>
            <div style={{ fontSize: 11.5, color: "var(--ink-2)", marginTop: 3 }}>
              Five tools, one artifact spine. Select a node.
            </div>
          </div>
          <div
            className="panel"
            style={{
              position: "absolute",
              right: 18,
              top: 20,
              padding: "9px 12px",
              maxWidth: 220,
              background: "rgba(10,10,14,0.66)",
              zIndex: 3,
            }}
          >
            <div className="row between">
              <Micro>Focus · 12d</Micro>
              <TrendingUp size={11} style={{ color: "#8ce99a" }} />
            </div>
            <div style={{ width: 150, marginTop: 6 }}>
              <Sparkline data={FOCUS_SPARK} accent="#8ce99a" />
            </div>
          </div>
        </div>
      </motion.section>

      {/* ── main grid ────────────────────────────────────────── */}
      <div className="home-grid">
        <div className="home-col">
          {/* Now */}
          <motion.div variants={rise} custom={3} initial="hidden" animate="show">
            <Panel
              flush
              head="Today · plan vs actual"
              right={
                <span className="row gap-8">
                  <span className="micro" style={{ color: "var(--ink-ghost)" }}>
                    5h 15m planned
                  </span>
                  <Link to="/kronos" className="btn btn--sm">
                    Open Kronos <ArrowUpRight size={11} />
                  </Link>
                </span>
              }
            >
              <div>
                {PLAN.map((slot, i) => {
                  const tool = toolById(slot.tool);
                  const over = slot.actual > slot.planned;
                  return (
                    <div
                      key={slot.time}
                      className={`slot ${slot.state === "now" ? "slot--now" : ""} ${
                        slot.state === "done" ? "slot--done" : ""
                      }`}
                      onMouseEnter={() => play("hover")}
                    >
                      <span className="slot__time">
                        {slot.state === "now" ? "● now" : slot.time}
                      </span>
                      <span className="col gap-4" style={{ minWidth: 0 }}>
                        <span className="slot__title truncate">
                          <b>{slot.title}</b>
                        </span>
                        <span className="row gap-6">
                          <span
                            className="dot"
                            style={{ color: tool.accent, width: 4, height: 4 }}
                          />
                          <span className="micro" style={{ fontSize: 8.5 }}>
                            {tool.name}
                          </span>
                          <span style={{ width: 54 }}>
                            <Meter
                              value={slot.planned ? slot.actual / slot.planned : 0}
                              tone={over ? "warn" : slot.state === "done" ? "ok" : undefined}
                            />
                          </span>
                        </span>
                      </span>
                      <span
                        className="num"
                        style={{
                          fontSize: 10,
                          color: over ? "var(--warn)" : "var(--ink-faint)",
                        }}
                      >
                        {slot.actual}m / {slot.planned}m
                      </span>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </motion.div>

          {/* Artifacts */}
          <motion.div variants={rise} custom={4} initial="hidden" animate="show">
            <Panel
              flush
              head="Artifacts · shared spine"
              right={<span className="micro">{ARTIFACTS.length} live</span>}
            >
              <div>
                {ARTIFACTS.map((a) => {
                  const tool = toolById(a.tool);
                  const Icon = TOOL_ICONS[tool.glyph];
                  const statusTone = a.status === "verified" ? "ok" : a.status === "ready" ? "accent" : "warn";
                  return (
                    <div
                      key={a.id}
                      className="artifact-row"
                      onMouseEnter={() => play("hover")}
                      onClick={() => {
                        play("open");
                        push(`${a.title} · ${a.kind}`, tool.accent);
                      }}
                    >
                      <span className="artifact-row__glyph" style={{ ["--glyph" as string]: tool.accent }}>
                        <Icon size={15} strokeWidth={1.6} />
                      </span>
                      <span className="col gap-2" style={{ minWidth: 0 }}>
                        <span className="row gap-6">
                          <span style={{ fontSize: 12.5, color: "var(--ink)" }} className="truncate">
                            {a.title}
                          </span>
                          {a.derivedFrom && (
                            <span className="micro" style={{ fontSize: 8, color: "var(--ink-ghost)" }}>
                              ↳ {a.derivedFrom}
                            </span>
                          )}
                        </span>
                        <span className="micro" style={{ fontSize: 8.5, letterSpacing: "0.1em" }}>
                          {a.kind} · {a.meta}
                        </span>
                      </span>
                      <Chip tone={statusTone as "ok" | "warn" | "accent"}>{a.status}</Chip>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </motion.div>
        </div>

        <div className="home-col">
          {/* Capture */}
          <motion.div variants={rise} custom={4} initial="hidden" animate="show">
            <Panel head="Quick capture" right={<Micro>⌘⇧C</Micro>}>
              <div className="row gap-8">
                <input
                  className="input"
                  placeholder="A task, a keyword, a thought…"
                  value={capture}
                  onChange={(e) => {
                    setCapture(e.target.value);
                    if (e.target.value.length % 3 === 0) play("type");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitCapture();
                  }}
                />
                <button className="btn btn--accent" onClick={submitCapture} aria-label="Capture">
                  <Plus size={14} />
                </button>
              </div>
              <div className="row gap-6" style={{ marginTop: 10 }}>
                <button className="btn btn--sm" onClick={() => { play("tick"); push("Keyword mode · timestamped", "#8ce99a"); }}>
                  <StickyNote size={12} /> Keyword
                </button>
                <button className="btn btn--sm" onClick={() => { play("tick"); push("Voice memo armed · 90s max", "#8ce99a"); }}>
                  <Mic size={12} /> Memo
                </button>
                <button className="btn btn--sm" onClick={() => { play("tick"); push("Task added to Kronos inbox", "#b79cff"); }}>
                  <Check size={12} /> Task
                </button>
                <span className="micro right" style={{ color: "var(--ink-ghost)" }}>
                  1 conv · 1 store
                </span>
              </div>
            </Panel>
          </motion.div>

          {/* Inbox */}
          <motion.div variants={rise} custom={5} initial="hidden" animate="show">
            <Panel flush head="Inbox · awaiting filing" right={<Chip tone="warn">4 unprocessed</Chip>}>
              <div>
                {INBOX.map((item) => {
                  const tool = toolById(item.tool);
                  const Icon =
                    item.kind === "keywords"
                      ? StickyNote
                      : item.kind === "memo"
                        ? Mic
                        : item.kind === "link"
                          ? Sparkles
                          : InboxIcon;
                  return (
                    <div
                      key={item.title}
                      className="inbox-item"
                      onMouseEnter={() => play("hover")}
                      onClick={() => { play("open"); push("Filed into Study Desk", tool.accent); }}
                    >
                      <span className="inbox-item__icon" style={{ color: tool.accent }}>
                        <Icon size={13} strokeWidth={1.6} />
                      </span>
                      <span className="col gap-2" style={{ minWidth: 0 }}>
                        <span style={{ fontSize: 12.5, color: "var(--ink-2)" }} className="truncate">
                          {item.title}
                        </span>
                        <span className="micro" style={{ fontSize: 8.5, letterSpacing: "0.08em" }}>
                          {item.meta}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </motion.div>

          {/* Patterns */}
          <motion.div variants={rise} custom={6} initial="hidden" animate="show">
            <Panel head="Kronos · this week" right={<Link to="/kronos" className="micro" style={{ color: "var(--brass)" }}>all →</Link>}>
              <div className="col gap-10">
                <div className="row between">
                  <Micro>Focus today</Micro>
                  <span className="num" style={{ fontSize: 11, color: "var(--ink-2)" }}>
                    4h 11m / 5h 15m
                  </span>
                </div>
                <Meter value={0.78} />
                <div style={{ marginTop: 4 }}>
                  {KRONOS_PATTERNS.slice(0, 3).map((p) => (
                    <div key={p.t} className="pattern">
                      <span className="pattern__v">{p.v}</span>
                      <span style={{ fontSize: 11.5, color: "var(--ink-dim)", lineHeight: 1.5 }}>{p.t}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          </motion.div>
        </div>
      </div>

      {/* ── tool index ───────────────────────────────────────── */}
      <div style={{ marginTop: 22 }}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <Micro bright>Tool index · 5 tools + library</Micro>
          <Link to="/atlas" className="micro" style={{ color: "var(--brass)" }}>
            308 skills indexed →
          </Link>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 12,
          }}
        >
          {TOOLS.map((tool, i) => {
            const Icon = TOOL_ICONS[tool.glyph];
            return (
              <motion.div
                key={tool.id}
                variants={rise}
                custom={6 + i}
                initial="hidden"
                animate="show"
              >
                <Link
                  to={tool.route}
                  className="skill-card"
                  style={{ ["--accent" as string]: tool.accent, minHeight: 132 }}
                  onMouseEnter={() => play("hover")}
                  onClick={() => play("open")}
                >
                  <span className="row between">
                    <span
                      className="artifact-row__glyph"
                      style={{ ["--glyph" as string]: tool.accent, width: 30, height: 30 }}
                    >
                      <Icon size={14} strokeWidth={1.6} />
                    </span>
                    <span className="skill-card__n" style={{ position: "static" }}>
                      0{i + 1}
                    </span>
                  </span>
                  <span className="skill-card__t" style={{ marginTop: 4 }}>{tool.name}</span>
                  <span className="skill-card__d">{tool.tagline}</span>
                  <span className="skill-card__foot">
                    <span className="micro" style={{ fontSize: 8, color: tool.accent }}>
                      {tool.skills.length} skills wired
                    </span>
                  </span>
                </Link>
              </motion.div>
            );
          })}
          <motion.div variants={rise} custom={11} initial="hidden" animate="show">
            <Link
              to="/study"
              className="skill-card"
              style={{ minHeight: 132, borderStyle: "dashed", background: "rgba(244,241,234,0.01)" }}
              onMouseEnter={() => play("hover")}
              onClick={() => play("open")}
            >
              <span className="row between">
                <span className="artifact-row__glyph" style={{ ["--glyph" as string]: "var(--brass)", width: 30, height: 30 }}>
                  <BookOpen size={14} strokeWidth={1.6} />
                </span>
              </span>
              <span className="skill-card__t" style={{ marginTop: 4 }}>Next capture</span>
              <span className="skill-card__d">Marketing Management · 09:00, LT-3. Ticker armed 5 min before.</span>
              <span className="skill-card__foot">
                <span className="micro" style={{ fontSize: 8 }}>scheduled by Kronos</span>
              </span>
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
