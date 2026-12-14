import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { reducedMotion } from "../../lib/motion";
import { WEEKS, dayStats, sampleHistory, squarify, streaks, treeData, valueOf, type Metric, type Node } from "./activity";
import { MONTHS, addDays, longDate, parse, type Task } from "./data";
import type { Mark } from "./marks";
import type { VItem } from "./vaultStore";

type Props = { today: string; tasks: Task[]; vault: Record<string, VItem[]>; marks: Record<string, Mark>; onDay: (date: string) => void };
const RAMP = ["#27272a", "#7c2d12", "#c2410c", "#f97316", "#fdba74"];
const mix = (a: string, b: string, t: number) => { const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16); return "#" + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, "0")).join(""); };
const rateColor = (r: number) => r < 0.5 ? mix("#27272a", "#7c2d12", r / 0.5) : mix("#7c2d12", "#c2410c", (r - 0.5) / 0.5);
const CELL = 17, GAP = 4, LEFT = 30, TOP = 22;

export function Insights({ today, tasks, vault, marks, onDay }: Props) {
  const [metric, setMetric] = useState<Metric>("done");
  const [by, setBy] = useState<"mins" | "count">("mins");
  const [drill, setDrill] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const heat = useRef<SVGSVGElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => { const w = wrap.current; if (w) w.scrollLeft = w.scrollWidth; }, []);
  const history = useMemo(() => sampleHistory(today), [today]);
  const days = useMemo(() => dayStats(history, tasks, vault, marks), [history, tasks, vault, marks]);

  // grid: columns are weeks starting Monday, last column holds today
  const start = useMemo(() => {
    const wd = (parse(today).getDay() + 6) % 7;
    return addDays(today, -(wd + (WEEKS - 1) * 7));
  }, [today]);
  const cells = useMemo(() => {
    const out: { date: string; col: number; row: number; v: number }[] = [];
    for (let c = 0; c < WEEKS; c++) for (let r = 0; r < 7; r++) {
      const date = addDays(start, c * 7 + r);
      if (date > today) continue;
      out.push({ date, col: c, row: r, v: valueOf(days.get(date), metric) });
    }
    return out;
  }, [start, today, days, metric]);
  const max = Math.max(1, ...cells.map((c) => c.v));
  const level = (v: number) => (v <= 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)));
  const st = useMemo(() => streaks(days, today, metric), [days, today, metric]);
  const total = cells.reduce((a, c) => a + c.v, 0);
  const active = cells.filter((c) => c.v > 0).length;
  const months = useMemo(() => cells.filter((c) => c.row === 0 && Number(c.date.slice(8)) <= 7).map((c) => ({ col: c.col, label: MONTHS[Number(c.date.slice(5, 7)) - 1].slice(0, 3) })), [cells]);

  const tree = useMemo(() => treeData(history, tasks, by), [history, tasks, by]);
  const level1 = drill ? (tree.find((n) => n.id === drill)?.children ?? []) : tree;
  const boxes = useMemo(() => squarify(level1), [level1]);

  // heat map sweeps in column by column
  useEffect(() => {
    const el = heat.current; if (!el || reducedMotion()) return;
    const c = gsap.fromTo(el.querySelectorAll(".kr-hc"), { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2.4)", stagger: { each: 0.004, from: "start" } });
    return () => { c.kill(); };
  }, [metric]);
  // tree map tiles drop in
  useEffect(() => {
    const el = root.current; if (!el || reducedMotion()) return;
    const c = gsap.fromTo(el.querySelectorAll(".kr-tm-t"), { opacity: 0, scale: 0.82, y: 14 }, { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: "expo.out", stagger: 0.05, clearProps: "transform" });
    return () => { c.kill(); };
  }, [drill, by]);

  const unit = metric === "focus" ? "min" : metric === "done" ? "done" : "items";
  const label = (v: number) => `${v} ${unit}`;
  const fmt = (v: number) => (by === "mins" ? (v >= 60 ? `${Math.round(v / 6) / 10} h` : `${v} min`) : `${v} task${v === 1 ? "" : "s"}`);
  const W = LEFT + WEEKS * (CELL + GAP), H = TOP + 7 * (CELL + GAP);

  return (
    <div className="kr-ins" ref={root}>
      <section className="kr-panel kr-ins-card">
        <header className="kr-ins-head">
          <div><p className="kr-eyebrow">Activity</p><h2>The last {WEEKS} weeks</h2></div>
          <div className="kr-seg" role="radiogroup" aria-label="Heat map metric">
            {([["done", "Tasks done"], ["focus", "Focus time"], ["all", "Everything"]] as const).map(([id, t]) => (
              <button key={id} role="radio" aria-checked={metric === id} className={metric === id ? "on" : ""} onClick={() => { sfx.kTick(true); setMetric(id); }}>{t}</button>
            ))}
          </div>
        </header>
        <div className="kr-heatwrap" ref={wrap} onPointerLeave={() => setTip(null)}>
          <svg ref={heat} viewBox={`0 0 ${W} ${H}`} className="kr-heat" role="img" aria-label={`Activity heat map, ${active} active days`}>
            {months.map((m) => <text key={m.col + m.label} x={LEFT + m.col * (CELL + GAP)} y={12} className="kr-hm">{m.label}</text>)}
            {["Mon", "Wed", "Fri"].map((d, i) => <text key={d} x={0} y={TOP + i * 2 * (CELL + GAP) + CELL - 4} className="kr-hm">{d}</text>)}
            {cells.map((c) => (
              <rect key={c.date} className={`kr-hc ${c.date === today ? "today" : ""}`} x={LEFT + c.col * (CELL + GAP)} y={TOP + c.row * (CELL + GAP)} width={CELL} height={CELL} rx={3} fill={RAMP[level(c.v)]}
                onPointerEnter={(e) => { const b = root.current!.getBoundingClientRect(); setTip({ x: e.clientX - b.left, y: e.clientY - b.top, text: `${longDate(c.date)} · ${c.v ? label(c.v) : "nothing logged"}` }); }}
                onClick={() => { sfx.paper(true); onDay(c.date); }} />
            ))}
          </svg>
        </div>
        <footer className="kr-ins-foot">
          <div className="kr-stats">
            <div><b>{st.cur}</b><span>day streak</span></div>
            <div><b>{st.best}</b><span>best streak</span></div>
            <div><b>{active}</b><span>active days</span></div>
            <div><b>{metric === "focus" ? `${Math.round(total / 6) / 10} h` : total}</b><span>{metric === "focus" ? "focused" : metric === "done" ? "tasks done" : "items"}</span></div>
          </div>
          <div className="kr-legend" aria-hidden="true">Less {RAMP.map((c) => <i key={c} style={{ background: c }} />)} More</div>
        </footer>
        <p className="kr-fine">Sample history fills the past weeks so the chart has shape. Your real tasks, focus sessions, vault items and bookmarks are counted on top.</p>
      </section>

      <section className="kr-panel kr-ins-card">
        <header className="kr-ins-head">
          <div>
            <p className="kr-eyebrow">Where the effort went</p>
            <h2 className="kr-crumbs">
              <button className={!drill ? "on" : ""} onClick={() => { if (drill) { sfx.kTick(false); setDrill(null); } }}>All subjects</button>
              {drill && <><span aria-hidden="true">/</span><button className="on">{drill}</button></>}
            </h2>
          </div>
          <div className="kr-seg" role="radiogroup" aria-label="Tree map size">
            {([["mins", "By time"], ["count", "By tasks"]] as const).map(([id, t]) => (
              <button key={id} role="radio" aria-checked={by === id} className={by === id ? "on" : ""} onClick={() => { sfx.kTick(true); setBy(id); }}>{t}</button>
            ))}
          </div>
        </header>
        <div className="kr-tm" role="list">
          {boxes.map(({ item, x, y, w, h }) => {
            const n = item as Node;
            const big = w * h > 700;
            return (
              <button key={n.id} role="listitem" className="kr-tm-t" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, ["--c" as string]: rateColor(n.rate) }}
                onClick={() => { if (!drill && n.children?.length) { sfx.kClunk(true); setDrill(n.id); } }} disabled={!!drill} aria-label={`${n.label}, ${fmt(n.value)}, ${Math.round(n.rate * 100)} percent finished`}>
                <span className="kr-tm-in">
                  <em>{n.label}</em>
                  {w * h > 160 && <small>{fmt(n.value)}</small>}
                  {big && <i className="kr-tm-bar"><b style={{ width: `${Math.round(n.rate * 100)}%` }} /></i>}
                  {big && <small className="kr-tm-r">{Math.round(n.rate * 100)}% finished</small>}
                </span>
              </button>
            );
          })}
        </div>
        <footer className="kr-ins-foot">
          <p className="kr-fine">Tile size is {by === "mins" ? "focus time" : "task count"}. Colour is how much of it is finished: dark is barely started, orange is done.{drill ? "" : " Click a subject to open it."}</p>
        </footer>
      </section>
      {tip && <div className="kr-tip" style={{ left: tip.x, top: tip.y }} role="status">{tip.text}</div>}
    </div>
  );
}
