import { useEffect, useState } from "react";
import { Check, Moon } from "lucide-react";
import { KRONOS_EVENTS, KRONOS_PATTERNS, KRONOS_TASKS, WEEK_BARS } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useReveal } from "../motion/useReveal";
import { useToasts } from "../hooks/useToasts";

const SLIP = ["underestimated", "interrupted", "avoidant", "blocked", "no time"];

const polar = (h: number, r: number, cx = 150, cy = 150) => {
  const a = ((h / 24) * 360 - 90) * (Math.PI / 180);
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};
const arc = (from: number, to: number, r: number) => {
  const [x1, y1] = polar(from, r);
  const [x2, y2] = polar(to, r);
  const span = (to - from + 24) % 24;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${span > 12 ? 1 : 0} 1 ${x2} ${y2}`;
};

/** deterministic day shape for the band */
const BARCODE = Array.from({ length: 96 }, (_, i) => {
  const h = i / 4;
  const wake = Math.max(0, Math.min(1, (h - 6.5) / 2));
  const sleep = Math.max(0, Math.min(1, (23 - h) / 3));
  const wobble = 0.5 + 0.5 * Math.sin(i * 0.9) * Math.cos(i * 0.31);
  const value = wake * sleep * (0.35 + 0.65 * wobble);
  return h >= 16 && h < 17.1 ? Math.max(0.06, value * 0.15) : value;
});

const NOW_H = 19 + 42 / 60;

/** owns the once-a-second tick so the dial and the 96 ticks never re-render for it */
function LiveSeconds() {
  const [s, setS] = useState(8);
  useEffect(() => {
    const id = window.setInterval(() => setS((v) => (v + 1) % 60), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <>{String(s).padStart(2, "0")}</>;
}

const hm = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;

export function Kronos() {
  const { play, portal } = useSound();
  const { push } = useToasts();
  useReveal([]);
  const [reason, setReason] = useState<string | null>("interrupted");
  const [energy, setEnergy] = useState(2);
  const [mood, setMood] = useState(3);
  const [tasks, setTasks] = useState(KRONOS_TASKS);
  const [closed, setClosed] = useState(false);

  const planned = KRONOS_EVENTS.reduce((a, e) => a + e.planned, 0);
  const actual = KRONOS_EVENTS.reduce((a, e) => a + e.actual, 0);
  const gap = KRONOS_EVENTS.filter((e) => e.kind === "gap").reduce((a, e) => a + e.actual, 0);
  const fidelity = Math.round((actual / planned) * 100);
  const nowIdx = Math.floor(NOW_H * 4);

  const toggle = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (!t.done) {
          play("success");
          push("closed · event written to kronos", "#cfa96b");
        } else play("tick");
        return { ...t, done: !t.done };
      }),
    );
  };

  return (
    <div className="k-page">
      <header className="k-bar">
        <span className="k-bar__l">
          <span className="k-bar__dot" />
          Kronos · chronograph
        </span>
        <span className="k-bar__m">day 343 · asia/kolkata · boundary 04:00</span>
        <span className="k-bar__r">two stores, one graph</span>
      </header>

      {/* ── the time, and the dial it hangs on ─────────────────── */}
      <section className="k-head">
        <div className="k-dial" aria-hidden="true">
          <svg viewBox="0 0 300 300">
            {Array.from({ length: 96 }, (_, i) => {
              const h = i / 4;
              const isHour = i % 4 === 0;
              const [x1, y1] = polar(h, isHour ? 104 : 108);
              const [x2, y2] = polar(h, 114);
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  className={isHour ? "k-tick is-h" : "k-tick"}
                />
              );
            })}
            {["00", "06", "12", "18"].map((label, i) => {
              const [x, y] = polar(i * 6, 128);
              return (
                <text key={label} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="k-num">
                  {label}
                </text>
              );
            })}
            <path d={arc(7, 21.5, 88)} className="k-arc is-plan" />
            <path d={arc(7.5, NOW_H, 76)} className="k-arc is-actual" />
            {KRONOS_EVENTS.filter((e) => e.kind === "gap").map((e) => {
              const [x, y] = polar(parseInt(e.time, 10) + parseInt(e.time.slice(3), 10) / 60, 88);
              return <circle key={e.time} cx={x} cy={y} r="2.6" className="k-gapmark" />;
            })}
            <line
              className="k-hand"
              x1={polar(NOW_H, 0)[0]}
              y1={polar(NOW_H, 0)[1]}
              x2={polar(NOW_H, 70)[0]}
              y2={polar(NOW_H, 70)[1]}
            />
            <line className="k-hand is-sec" x1={150} y1={150} x2={polar(NOW_H, 98)[0]} y2={polar(NOW_H, 98)[1]} />
            <circle cx="150" cy="150" r="2.6" className="k-pin" />
            <circle cx="150" cy="150" r="134" className="k-rim" />
          </svg>
          <span className="k-dial__cap">24 h · plan dashed · actual solid · gap marked</span>
        </div>

        <div className="k-head__type">
          <div className="k-numerals" aria-label="The time is 19:42">
            19<span className="k-colon">:</span>42
            <small>
              :<LiveSeconds />
            </small>
          </div>
          <p className="k-lede">
            <b>{hm(actual)}</b> recorded against <b>{hm(planned)}</b> planned. A single gap of{" "}
            <b>{gap} minutes</b> at 16:10 was never logged. Tomorrow is built from this,{" "}
            not from what was intended.
          </p>
          <dl className="k-figs">
            <div>
              <dt>fidelity</dt>
              <dd>{fidelity}<span>%</span></dd>
            </div>
            <div>
              <dt>unlogged</dt>
              <dd>{gap}<span>m</span></dd>
            </div>
            <div>
              <dt>to assignment</dt>
              <dd>T<span>−4</span></dd>
            </div>
            <div>
              <dt>open tasks</dt>
              <dd>{tasks.filter((t) => !t.done).length}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ── the day as a band of quarter hours ─────────────────── */}
      <section className="k-band" data-rv>
        <header className="k-sec">
          <h2>Tuesday, quarter-hour resolution</h2>
          <span>96 intervals · gaps in rust</span>
        </header>
        <div className="k-band__field" role="img" aria-label="Day density, quarter-hour resolution">
          {BARCODE.map((v, i) => (
            <i
              key={i}
              className={i === nowIdx ? "is-now" : v < 0.17 ? "is-gap" : undefined}
              style={{ height: `${Math.max(5, v * 100)}%` }}
            />
          ))}
        </div>
        <div className="k-band__scale">
          {["00", "03", "06", "09", "12", "15", "18", "21", "24"].map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
      </section>

      {/* ── plan against actual, as a table ────────────────────── */}
      <div className="k-cols">
        <div className="k-col-a">
          <section className="k-tl" data-rv>
            <header className="k-sec">
              <h2>Plan against actual</h2>
              <span>{fidelity}% fidelity · one overrun is worth the debt</span>
            </header>
            <div className="k-tl__head">
              <span>time</span>
              <span>slot</span>
              <span>plan</span>
              <span>actual</span>
              <span>delta</span>
            </div>
            {KRONOS_EVENTS.map((e) => {
              const over = e.planned > 0 && e.actual > e.planned;
              const delta = e.planned ? e.actual - e.planned : e.actual;
              return (
                <div key={e.time} className={`k-tl__row is-${e.state}`}>
                  <span className="k-tl__t">{e.time}</span>
                  <span className="k-tl__x">
                    <b>{e.title}</b>
                    <em>{e.kind}{e.state === "now" ? " · live" : ""}</em>
                    {e.planned > 0 && (
                      <span className="k-meter" aria-hidden="true">
                        <i style={{ width: `${Math.min(100, (e.actual / Math.max(e.planned, e.actual)) * 100)}%` }} />
                      </span>
                    )}
                  </span>
                  <span className="k-tl__n">{e.planned ? `${e.planned}m` : "—"}</span>
                  <span className="k-tl__n">{e.actual ? `${e.actual}m` : "—"}</span>
                  <span className={`k-tl__d ${over ? "is-over" : ""}`}>
                    {delta === 0 ? "—" : `${delta > 0 ? "+" : "−"}${Math.abs(delta)}`}
                  </span>
                </div>
              );
            })}
          </section>

          <section className="k-tasks" data-rv>
            <header className="k-sec">
              <h2>Open tasks</h2>
              <span>carried, swept, or finally closed</span>
            </header>
            {tasks.map((t) => (
              <div key={t.id} className={`k-task ${t.done ? "is-done" : ""}`}>
                <button
                  className={`k-task__box ${t.done ? "is-on" : ""}`}
                  onClick={() => toggle(t.id)}
                  aria-pressed={t.done}
                  aria-label={`Mark ${t.title}`}
                >
                  {t.done && <Check size={11} strokeWidth={3} />}
                </button>
                <span className="k-task__t">{t.title}</span>
                <span className="k-task__m">est {t.est}</span>
                <span className="k-task__d">
                  {t.slipped > 0 ? `slipped ×${t.slipped}` : "on time"} · {t.due}
                </span>
              </div>
            ))}
          </section>
        </div>

        <aside className="k-col-b">
          <section className="k-close" data-rv>
            <header className="k-sec">
              <h2>Close-out</h2>
              <span>21:30 · three questions</span>
            </header>

            <div className="k-q">
              <span className="k-q__l">01 · what slipped, and why</span>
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
              <span className="k-q__l">02 · energy now</span>
              <div className="k-opts">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    className={`k-opt is-num ${energy === n ? "is-on" : ""}`}
                    onClick={() => { setEnergy(n); play("tick"); }}
                    aria-label={`Energy ${n}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <span className="k-q__hint">sets tomorrow's hard window</span>
            </div>

            <div className="k-q">
              <span className="k-q__l">03 · mood</span>
              <div className="k-opts">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    className={`k-opt is-num ${mood === n ? "is-on" : ""}`}
                    onClick={() => { setMood(n); play("tick"); }}
                    aria-label={`Mood ${n}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <button
              className="k-act"
              disabled={closed}
              onClick={() => {
                setClosed(true);
                play("chime");
                push("day closed · tomorrow planned from actuals", "#cfa96b");
              }}
              onMouseEnter={() => play("hover")}
            >
              <Moon size={13} /> {closed ? "Day closed" : "Close the day"}
            </button>
          </section>

          <section className="k-weeksec" data-rv>
            <header className="k-sec">
              <h2>This week</h2>
              <span>plan pale · actual brass</span>
            </header>
            <div className="k-week">
              {WEEK_BARS.map((d) => (
                <div key={d.id} className="k-week__day">
                  <div className="k-week__bars">
                    <i className="is-plan" style={{ height: `${d.plan * 0.68}px` }} />
                    <i className={`is-actual ${d.actual < d.plan * 0.7 ? "is-short" : ""}`} style={{ height: `${d.actual * 0.68}px` }} />
                  </div>
                  <span className="k-week__d">{d.d}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="k-pat" data-rv>
            <header className="k-sec">
              <h2>Patterns</h2>
              <span>from your own log, not a score</span>
            </header>
            {KRONOS_PATTERNS.map((p) => (
              <div key={p.t} className="k-pat__i">
                <span className="k-pat__v">{p.v}</span>
                <span className="k-pat__t">{p.t}</span>
              </div>
            ))}
          </section>
        </aside>
      </div>

      <footer className="k-foot">
        <span>Kronos · chronograph · every number above is a logged event</span>
        <span className="k-foot__ports">
          {[
            ["study", "#8fd18f"],
            ["forge", "#ff5b21"],
            ["scout", "#8ff0ff"],
          ].map(([n, c]) => (
            <button
              key={n}
              className="k-port"
              onClick={() => { portal(0.7); push(`weekly read → ${n}`, c); }}
              onMouseEnter={() => play("hover")}
            >
              send the week to {n}
            </button>
          ))}
        </span>
      </footer>
    </div>
  );
}
