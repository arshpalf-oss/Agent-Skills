import { useEffect, useMemo, useState } from "react";
import { Check, Moon, Zap } from "lucide-react";
import { KRONOS_EVENTS, KRONOS_PATTERNS, KRONOS_TASKS, WEEK_BARS } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useReveal } from "../motion/useReveal";
import { useToasts } from "../hooks/useToasts";

const SLIP = ["underestimated", "interrupted", "avoidant", "blocked", "no time"];

const polar = (h: number, r: number, cx = 140, cy = 140) => {
  const a = ((h / 24) * 360 - 90) * (Math.PI / 180);
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};
const arc = (from: number, to: number, r: number) => {
  const [x1, y1] = polar(from, r);
  const [x2, y2] = polar(to, r);
  const span = (to - from + 24) % 24;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${span > 12 ? 1 : 0} 1 ${x2} ${y2}`;
};

/** deterministic day shape for the barcode field */
const BARCODE = Array.from({ length: 96 }, (_, i) => {
  const h = i / 4;
  const wake = Math.max(0, Math.min(1, (h - 6.5) / 2));
  const sleep = Math.max(0, Math.min(1, (23 - h) / 3));
  const wobble = 0.5 + 0.5 * Math.sin(i * 0.9) * Math.cos(i * 0.31);
  const value = wake * sleep * (0.35 + 0.65 * wobble);
  return h >= 16 && h < 17.1 ? Math.max(0.06, value * 0.15) : value;
});

const NOW_H = 19 + 42 / 60;

/** owns the once-a-second tick so the dial and 96 bars never re-render for it */
function LiveSeconds() {
  const [s, setS] = useState(8);
  useEffect(() => {
    const id = window.setInterval(() => setS((v) => (v + 1) % 60), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <>{String(s).padStart(2, "0")}</>;
}

export function Kronos() {
  const { play } = useSound();
  const { push } = useToasts();
  useReveal([]);
  const [reason, setReason] = useState<string | null>("interrupted");
  const [energy, setEnergy] = useState(2);
  const [mood, setMood] = useState(3);
  const [tasks, setTasks] = useState(KRONOS_TASKS);

  const planned = KRONOS_EVENTS.reduce((a, e) => a + e.planned, 0);
  const actual = KRONOS_EVENTS.reduce((a, e) => a + e.actual, 0);
  const gap = KRONOS_EVENTS.filter((e) => e.kind === "gap").reduce((a, e) => a + e.actual, 0);
  const fidelity = Math.round((actual / planned) * 100);

  const ticks = useMemo(() => Array.from({ length: 96 }, (_, i) => i), []);
  const nowIdx = Math.floor(NOW_H * 4);

  const toggle = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (!t.done) { play("success"); push(`closed · event written to kronos`, "#b79cff"); }
        else play("tick");
        return { ...t, done: !t.done };
      }),
    );
  };

  return (
    <div className="k-room">
      <div className="k-wrap">
        <header className="k-top">
          <span className="k-top__l">
            <span className="k-top__dot" />
            kronos · chronograph · day 343
          </span>
          <span className="k-top__r">
            <span>boundary 04:00</span>
            <span>asia/kolkata</span>
          </span>
        </header>

        {/* ── hero ─────────────────────────────────────────── */}
        <section className="k-hero k-glass" data-rv>
          <div>
            <div className="k-numerals" aria-label="Current time 19:42">
              19<i>:</i>42<small>:<LiveSeconds /></small>
            </div>

            <p className="k-sub">
              <b>{Math.floor(actual / 60)}h {actual % 60}m</b> actual against <b>{Math.floor(planned / 60)}h {planned % 60}m</b> planned.
              One gap of <b>{gap} minutes</b> was logged at 16:10. Tomorrow's plan is built from what
              actually happened, not what you intended.
            </p>

            <div className="k-chips">
              <span className="k-chip k-chip--ok">{fidelity}% fidelity</span>
              <span className="k-chip k-chip--warn">{gap}m unlogged</span>
              <span className="k-chip">t−4 assignment</span>
              <span className="k-chip">4 open tasks</span>
            </div>
          </div>

          <div className="k-dial" aria-hidden="true">
            <svg viewBox="0 0 280 280">
              {ticks.map((i, idx) => {
                const h = i / 4;
                const isHour = i % 4 === 0;
                const [x1, y1] = polar(h, isHour ? 96 : 100);
                const [x2, y2] = polar(h, 106);
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={isHour ? "k-tick k-tick--h" : "k-tick"} />;
              })}
              <path d={arc(7, 21.5, 84)} className="k-arc k-arc--plan" />
              <path d={arc(7.5, NOW_H, 72)} className="k-arc k-arc--actual" />
              {[
                ["00", 0], ["06", 6], ["12", 12], ["18", 18],
              ].map(([label, h]) => {
                const [x, y] = polar(h as number, 58);
                return <text key={label as string} x={x} y={y} textAnchor="middle" dominantBaseline="middle">{label}</text>;
              })}
              <line
                className="k-hand-glow"
                x1={polar(NOW_H, 0)[0]} y1={polar(NOW_H, 0)[1]}
                x2={polar(NOW_H, 60)[0]} y2={polar(NOW_H, 60)[1]}
              />
              <line
                className="k-hand"
                x1={polar(NOW_H, 0)[0]} y1={polar(NOW_H, 0)[1]}
                x2={polar(NOW_H, 66)[0]} y2={polar(NOW_H, 66)[1]}
              />
              <line
                className="k-hand-sec"
                x1={140} y1={140}
                x2={polar(NOW_H, 92)[0]} y2={polar(NOW_H, 92)[1]}
              />
              <circle cx="140" cy="140" r="3.2" fill="#f2edff" />
              <circle cx="140" cy="140" r="118" fill="none" stroke="rgba(183,156,255,0.16)" strokeWidth="1" />
            </svg>
            <span className="k-dial__cap">24h · plan dashed · actual solid</span>
          </div>
        </section>

        {/* ── barcode of the day ───────────────────────────── */}
        <div className="k-barcode">
          <div className="k-barcode__band" role="img" aria-label="Day density, quarter-hour resolution">
            {BARCODE.map((v, i) => (
              <i
                key={i}
                className={i === nowIdx ? "is-now" : v < 0.17 ? "is-gap" : undefined}
                style={{ height: `${Math.max(6, v * 100)}%` }}
              />
            ))}
          </div>
          <div className="k-barcode__meta">
            <span>00 · sleep</span>
            <span>07 · wake</span>
            <span>16 · gap</span>
            <span>19:42 · now</span>
            <span>24 · boundary</span>
          </div>
        </div>

        {/* ── grid ─────────────────────────────────────────── */}
        <div className="k-grid">
          <div className="k-col">
            <section className="k-glass k-card" data-rv>
              <div className="k-card__h">
                <span>timeline · <b>tuesday</b></span>
                <span>{fidelity}% fidelity</span>
              </div>
              <div className="k-tl">
                {KRONOS_EVENTS.map((e) => {
                  const over = e.planned > 0 && e.actual > e.planned;
                  return (
                    <div key={e.time} className="k-tl__row">
                      <span className="k-tl__t">{e.time}</span>
                      <span className={`k-tl__dot ${e.kind === "gap" ? "is-gap" : e.state === "now" ? "is-now" : ""}`} />
                      <span className="k-tl__title">
                        {e.title}
                        <small>{e.kind}{e.state === "now" ? " · live" : ""}</small>
                        {e.planned > 0 && (
                          <span style={{ display: "block", marginTop: 5 }}>
                            <span className={`k-meter ${over ? "k-meter--warn" : ""}`} style={{ maxWidth: 260 }}>
                              <i style={{ width: `${Math.min(100, (e.actual / Math.max(e.planned, e.actual)) * 100)}%` }} />
                            </span>
                          </span>
                        )}
                      </span>
                      <span className={`k-tl__v ${over ? "is-over" : ""}`}>
                        {e.actual}m{e.planned ? ` / ${e.planned}m` : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="k-glass k-card" data-rv>
              <div className="k-card__h">
                <span>open tasks</span>
                <span>2 carried · 3 slipped</span>
              </div>
              {tasks.map((t) => (
                <div key={t.id} className={`k-task ${t.done ? "is-done" : ""}`}>
                  <button
                    className={`k-task__box ${t.done ? "is-on" : ""}`}
                    onClick={() => toggle(t.id)}
                    aria-pressed={t.done}
                    aria-label={`Mark ${t.title}`}
                  >
                    {t.done && <Check size={10} strokeWidth={3} />}
                  </button>
                  <span className="k-task__title">
                    {t.title}
                    <span className="k-task__meta" style={{ display: "block", marginTop: 2 }}>est {t.est}</span>
                  </span>
                  <span className="k-task__meta">
                    {t.slipped > 0 ? `slipped ×${t.slipped}` : ""} {t.due}
                  </span>
                </div>
              ))}
            </section>
          </div>

          <div className="k-col">
            <section className="k-glass k-card" data-rv>
              <div className="k-card__h">
                <span>close-out · <b>21:30</b></span>
                <span>3 questions</span>
              </div>

              <div className="k-q">
                <div className="k-q__l">01 · what slipped, and why</div>
                <div className="k-opts">
                  {SLIP.map((r) => (
                    <button
                      key={r}
                      className={`k-opt ${reason === r ? "is-on" : ""}`}
                      onClick={() => { setReason(r); play("tick"); }}
                      aria-pressed={reason === r}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="k-q">
                <div className="k-q__l">02 · energy now</div>
                <div className="k-opts">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      className={`k-opt ${energy === n ? "is-on" : ""}`}
                      style={{ width: 32, justifyContent: "center", padding: "5px 0" }}
                      onClick={() => { setEnergy(n); play("tick"); }}
                      aria-label={`Energy ${n}`}
                    >
                      {n}
                    </button>
                  ))}
                  <span className="k-opt" style={{ border: 0, color: "var(--k-faint)" }}>
                    <Zap size={9} style={{ display: "inline", marginRight: 4 }} />
                    sets tomorrow's hard window
                  </span>
                </div>
              </div>

              <div className="k-q">
                <div className="k-q__l">03 · mood</div>
                <div className="k-opts">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      className={`k-opt ${mood === n ? "is-on" : ""}`}
                      style={{ width: 32, justifyContent: "center", padding: "5px 0" }}
                      onClick={() => { setMood(n); play("tick"); }}
                      aria-label={`Mood ${n}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <button
                className="k-btn"
                style={{ marginTop: 18 }}
                onClick={() => { play("chime"); push("Day closed · tomorrow planned from actuals", "#b79cff"); }}
                onMouseEnter={() => play("hover")}
              >
                <Moon size={11} /> close the day
              </button>
            </section>

            <section className="k-glass k-card" data-rv>
              <div className="k-card__h">
                <span>week · plan vs actual</span>
                <span>71%</span>
              </div>
              <div className="k-week">
                {WEEK_BARS.map((d) => (
                  <div key={d.id} className="k-week__day">
                    <div className="k-week__bars">
                      <i style={{ height: `${d.plan * 0.64}px`, background: "rgba(183,156,255,0.26)" }} />
                      <i
                        style={{
                          height: `${d.actual * 0.64}px`,
                          background: d.actual < d.plan * 0.7 ? "#ffd98a" : "#c9b6ff",
                          boxShadow: "0 0 10px rgba(201,182,255,0.4)",
                        }}
                      />
                    </div>
                    <span className="k-week__d">{d.d}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="k-glass k-card" data-rv>
              <div className="k-card__h">
                <span>patterns · from your own log</span>
                <span>no score</span>
              </div>
              {KRONOS_PATTERNS.map((p) => (
                <div key={p.t} className="k-pattern">
                  <span className="k-pattern__v">{p.v}</span>
                  <span className="k-pattern__t">{p.t}</span>
                </div>
              ))}
            </section>
          </div>
        </div>

        <footer className="k-foot">
          <span>kronos · chronograph · two stores, one graph</span>
          <span style={{ display: "flex", gap: 7 }}>
            {[
              ["study", "#8fd18f"],
              ["forge", "#ff5b21"],
              ["scout", "#8ff0ff"],
            ].map(([n, c]) => (
              <button
                key={n}
                className="k-port"
                onClick={() => { play("transfer"); push(`weekly read → ${n}`, c); }}
                onMouseEnter={() => play("hover")}
              >
                {n}
              </button>
            ))}
          </span>
        </footer>
      </div>
    </div>
  );
}
