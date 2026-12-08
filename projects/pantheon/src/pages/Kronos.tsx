import { useState } from "react";
import { motion } from "framer-motion";
import { Check, ChevronRight, CircleDashed, Moon, Sun, Zap } from "lucide-react";
import { Chip, Meter, Micro, Num, Panel } from "../components/Bits";
import {
  KRONOS_EVENTS,
  KRONOS_PATTERNS,
  KRONOS_TASKS,
  WEEK_BARS,
} from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

const KIND_COLOR: Record<string, string> = {
  study: "#8ce99a",
  lecture: "#7fe3ff",
  artifact: "#ffb86b",
  rest: "#9a958c",
  gap: "#ff8b7a",
  review: "#b79cff",
};

const SLIP_REASONS = ["underestimated", "interrupted", "avoidant", "blocked", "no time"];

export function Kronos() {
  const { play } = useSound();
  const { push } = useToasts();
  const [tasks, setTasks] = useState(KRONOS_TASKS);
  const [reason, setReason] = useState<string | null>(null);
  const [mood, setMood] = useState<number | null>(3);
  const [energy, setEnergy] = useState<number | null>(2);

  const toggle = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (!t.done) {
          play("success");
          push(`“${t.title.slice(0, 30)}…” closed · event written`, "#b79cff");
        } else {
          play("tick");
        }
        return { ...t, done: !t.done };
      }),
    );
  };

  const planned = KRONOS_EVENTS.reduce((a, e) => a + e.planned, 0);
  const actual = KRONOS_EVENTS.reduce((a, e) => a + e.actual, 0);
  const gap = KRONOS_EVENTS.filter((e) => e.kind === "gap").reduce((a, e) => a + e.actual, 0);

  return (
    <div className="page" data-tool="kronos">
      <div className="page-head">
        <div className="page-head__l">
          <div className="kicker">
            <span className="kicker__dot" />
            Kronos · the clock the other tools run on
          </div>
          <h1 className="page-title">
            What you planned, what <em>actually happened</em>.
          </h1>
          <p className="page-sub">
            Two stores, one graph: intentions in <span className="mono">planSlots</span>, evidence in{" "}
            <span className="mono">events</span>. Day boundary at 04:00 so late nights do not split
            your week in half.
          </p>
        </div>
        <div className="row gap-8">
          <Chip tone="warn">
            <CircleDashed size={10} /> {gap}m unlogged
          </Chip>
          <Chip tone="accent" accent="#b79cff">
            T-4 assignment
          </Chip>
        </div>
      </div>

      <div className="kronos-grid">
        <div className="col gap-18" style={{ gap: 18 }}>
          <Panel
            head="Tuesday · timeline"
            right={
              <span className="row gap-10">
                <Micro>
                  {Math.floor(actual / 60)}h {actual % 60}m actual · {Math.floor(planned / 60)}h{" "}
                  {planned % 60}m planned
                </Micro>
                <Chip tone={actual / planned > 0.8 ? "ok" : "warn"}>
                  {Math.round((actual / planned) * 100)}% fidelity
                </Chip>
              </span>
            }
          >
            <div className="tl">
              {KRONOS_EVENTS.map((e, i) => {
                const color = KIND_COLOR[e.kind] ?? "#9a958c";
                const over = e.planned > 0 && e.actual > e.planned;
                return (
                  <motion.div
                    key={e.time}
                    className={`tl-row ${e.state === "done" ? "is-done" : ""} ${e.state === "now" ? "is-now" : ""}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.32 }}
                  >
                    <span className="tl-row__time">{e.time}</span>
                    <div className="tl-row__body">
                      <div className="row gap-8 between wrap">
                        <span className="tl-chip">
                          <span className="dot" style={{ color }} />
                          {e.title}
                          {e.kind === "gap" && (
                            <span className="micro" style={{ color: "var(--bad)", fontSize: 8 }}>
                              gap
                            </span>
                          )}
                        </span>
                        <span className="row gap-8">
                          <span
                            className="num"
                            style={{ fontSize: 9.5, color: over ? "var(--warn)" : "var(--ink-faint)" }}
                          >
                            {e.actual}m{e.planned ? ` / ${e.planned}m` : ""}
                          </span>
                          {e.state === "now" && <Chip tone="ok">live</Chip>}
                        </span>
                      </div>
                      {e.planned > 0 && (
                        <div className="tl-bar">
                          <i
                            style={{
                              width: `${Math.min(100, (e.actual / Math.max(e.planned, e.actual)) * 100)}%`,
                              background: over ? "var(--warn)" : color,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="row gap-10 wrap" style={{ marginTop: 14 }}>
              <span className="micro">auto-detected from artifacts</span>
              <span className="micro" style={{ color: "var(--ink-ghost)" }}>
                Scout run · Quill edit · Forge render · 3 manual stamps
              </span>
            </div>
          </Panel>

          <Panel
            head="Open tasks"
            right={
              <span className="row gap-8">
                <Chip tone="warn">2 carried over</Chip>
                <Chip>slipped ×2</Chip>
              </span>
            }
          >
            <div>
              {tasks.map((t) => (
                <div key={t.id} className={`task-row ${t.done ? "is-done" : ""}`}>
                  <button
                    className={`task-check ${t.done ? "is-on" : ""}`}
                    onClick={() => toggle(t.id)}
                    aria-pressed={t.done}
                    aria-label={`Mark ${t.title} ${t.done ? "not done" : "done"}`}
                  >
                    {t.done && <Check size={10} strokeWidth={3} />}
                  </button>
                  <span className="task-title" style={{ fontSize: 12.5 }}>
                    {t.title}
                    <span className="micro" style={{ marginLeft: 8, fontSize: 8.5, color: "var(--ink-ghost)" }}>
                      est {t.est}
                    </span>
                  </span>
                  <span className="row gap-8">
                    {t.slipped > 0 && <Chip tone="warn">slipped ×{t.slipped}</Chip>}
                    <span className="micro" style={{ fontSize: 8.5 }}>
                      {t.due}
                    </span>
                  </span>
                </div>
              ))}
            </div>
            <div className="trusted" style={{ marginTop: 12, fontSize: 11, color: "var(--ink-faint)" }}>
              Slipped tasks carry forward automatically. No re-typing — that is where trackers die.
            </div>
          </Panel>
        </div>

        <div className="col gap-18" style={{ gap: 18 }}>
          <Panel
            head="Close-out · 3 questions"
            right={<Chip tone="accent" accent="#b79cff">21:30</Chip>}
          >
            <div className="col gap-12">
              <div>
                <Micro>01 · what slipped, and why</Micro>
                <div className="row gap-4 wrap" style={{ marginTop: 6 }}>
                  {SLIP_REASONS.map((r) => (
                    <button
                      key={r}
                      className={`cat-pill ${reason === r ? "is-on" : ""}`}
                      style={{ height: 24, fontSize: 8.5 }}
                      onClick={() => {
                        setReason(r);
                        play("tick");
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Micro>02 · energy now</Micro>
                <div className="row gap-6" style={{ marginTop: 6 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      className={`cat-pill ${energy === n ? "is-on" : ""}`}
                      style={{ width: 30, justifyContent: "center", padding: 0 }}
                      onClick={() => {
                        setEnergy(n);
                        play("tick");
                      }}
                      aria-label={`Energy ${n}`}
                    >
                      {n}
                    </button>
                  ))}
                  <span className="micro" style={{ marginLeft: 6 }}>
                    <Zap size={10} /> feeds tomorrow's hard-task window
                  </span>
                </div>
              </div>

              <div>
                <Micro>03 · mood</Micro>
                <div className="row gap-6" style={{ marginTop: 6 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      className={`cat-pill ${mood === n ? "is-on" : ""}`}
                      style={{ width: 30, justifyContent: "center", padding: 0 }}
                      onClick={() => {
                        setMood(n);
                        play("tick");
                      }}
                      aria-label={`Mood ${n}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <button
                className="btn btn--accent gold"
                style={{ ["--accent" as string]: "#b79cff", marginTop: 4 }}
                onClick={() => {
                  play("chime");
                  push("Day closed · 3 reasons logged · tomorrow planned", "#b79cff");
                }}
              >
                <Moon size={13} /> Close the day
              </button>
            </div>
          </Panel>

          <Panel head="Week · plan vs actual" right={<Micro>planned ▏ actual</Micro>}>
            <div className="row" style={{ gap: 10, alignItems: "flex-end", height: 96 }}>
              {WEEK_BARS.map((d) => (
                <div key={d.d} className="col gap-4" style={{ flex: 1, alignItems: "center" }}>
                  <div className="row gap-4" style={{ alignItems: "flex-end", height: 72 }}>
                    <div
                      style={{
                        width: 6,
                        height: `${d.plan * 0.72}px`,
                        background: "rgba(183,156,255,0.28)",
                        borderRadius: 2,
                      }}
                      title={`planned ${d.plan}`}
                    />
                    <div
                      style={{
                        width: 6,
                        height: `${d.actual * 0.72}px`,
                        background: d.actual < d.plan * 0.7 ? "var(--warn)" : "var(--kronos)",
                        borderRadius: 2,
                        boxShadow: "0 0 10px rgba(183,156,255,0.4)",
                      }}
                      title={`actual ${d.actual}`}
                    />
                  </div>
                  <span className="micro" style={{ fontSize: 8 }}>
                    {d.d}
                  </span>
                </div>
              ))}
            </div>
            <div className="row between" style={{ marginTop: 14 }}>
              <Micro>7-day fidelity</Micro>
              <span className="num" style={{ fontSize: 13, color: "var(--kronos)" }}>
                71%
              </span>
            </div>
            <div style={{ marginTop: 6 }}>
              <Meter value={0.71} />
            </div>
          </Panel>

          <Panel head="Patterns · earned from your own log" right={<Sun size={12} style={{ color: "var(--warn)" }} />}>
            <div>
              {KRONOS_PATTERNS.map((p, i) => (
                <div key={p.t} className="pattern">
                  <Num n={i + 1} />
                  <span className="pattern__v">{p.v}</span>
                  <span style={{ fontSize: 11.5, color: "var(--ink-dim)", lineHeight: 1.5 }}>{p.t}</span>
                </div>
              ))}
            </div>
            <div className="row between" style={{ marginTop: 12 }}>
              <span className="micro" style={{ color: "var(--ink-ghost)" }}>
                no productivity score, by design
              </span>
              <button
                className="micro row gap-4"
                style={{ color: "var(--brass)" }}
                onClick={() => {
                  play("tick");
                  push("Weekly read → Forge report deck", "#ff7a5c");
                }}
              >
                render weekly read <ChevronRight size={10} />
              </button>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
