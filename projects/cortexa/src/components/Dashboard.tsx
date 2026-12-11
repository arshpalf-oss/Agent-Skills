import { useEffect, useMemo, useRef, useState } from "react";
import { Dial } from "./Dial";
import { Meter } from "./Meter";
import { sfx } from "../lib/audio";

/** Sample data only: a deterministic pseudo-random week grid so it looks the same every load. */
function grid() {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 7 * 26 }, () => Math.floor(r() * r() * 5));
}
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type P = { energy: number; onEnergy: (v: number) => void; onPing: () => void };

export function Dashboard({ energy, onEnergy, onPing }: P) {
  const cells = useMemo(grid, []);
  const [tip, setTip] = useState("Hover a day");
  const [tasks, setTasks] = useState([
    { t: "Case study: Tata Motors", d: true },
    { t: "Finance quiz revision", d: false },
    { t: "Marketing presentation", d: false },
    { t: "Read lecture 14 notes", d: true },
  ]);
  const clock = useRef<HTMLDivElement>(null);
  const sec = useRef<SVGCircleElement>(null);
  const graph = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      if (clock.current) clock.current.textContent = d.toLocaleTimeString("en-GB");
      sec.current?.setAttribute("stroke-dashoffset", String(1 - (d.getSeconds() + d.getMilliseconds() / 1000) / 60));
    };
    let raf = 0;
    const loop = () => { tick(); raf = requestAnimationFrame(loop); };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const c = graph.current!, g = c.getContext("2d")!;
    c.width = 640; c.height = 200; g.scale(2, 2);
    const pts: number[] = Array.from({ length: 80 }, () => 0.5);
    let raf = 0, last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last > 120) { last = t; pts.push(Math.min(0.95, Math.max(0.05, pts[pts.length - 1] + (Math.random() - 0.5) * 0.18))); pts.shift(); }
      g.clearRect(0, 0, 320, 100);
      g.strokeStyle = "rgba(255,255,255,.08)";
      for (let y = 20; y < 100; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(320, y); g.stroke(); }
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(i * 4, 100 - p * 90) : g.moveTo(0, 100 - p * 90)));
      g.strokeStyle = "#fff"; g.lineWidth = 1.4; g.stroke();
      g.lineTo(316, 100); g.lineTo(0, 100); g.fillStyle = "rgba(255,255,255,.06)"; g.fill();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const stats: [string, number][] = [["Facts checked", 311], ["Notes built", 42], ["Decks forged", 9], ["Tasks done", 128]];
  return (
    <div className="dash" data-ui>
      <div className="tile t-clock" data-cursor="Live">
        <span className="mono dim">LOCAL TIME</span>
        <div className="clock" ref={clock} />
        <svg viewBox="0 0 100 100" className="ring" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.12)" />
          <circle ref={sec} cx="50" cy="50" r="44" fill="none" stroke="#fff" strokeWidth="1.5" pathLength={1} strokeDasharray="1" strokeDashoffset="1" transform="rotate(-90 50 50)" />
        </svg>
      </div>

      <div className="tile t-heat">
        <div className="tile-h"><span className="mono dim">ACTIVITY · 26 WEEKS</span><span className="mono dim">SAMPLE DATA</span></div>
        <div className="heat" onMouseLeave={() => setTip("Hover a day")}>
          {cells.map((v, i) => (
            <i key={i} data-v={v} style={{ gridRow: (i % 7) + 1, gridColumn: Math.floor(i / 7) + 1, ["--d" as string]: `${(i % 7) * 20 + Math.floor(i / 7) * 14}ms` }}
              onMouseEnter={() => { setTip(`Wk ${Math.floor(i / 7) + 1} · ${DAYS[i % 7]} · ${v * 2} activities`); sfx.tick(0.6 + v * 0.2); }} />
          ))}
        </div>
        <span className="mono tip">{tip}</span>
      </div>

      <div className="tile t-stats">
        {stats.map(([l, n]) => (
          <div key={l}><b className="count" data-to={n}>0</b><span className="mono dim">{l.toUpperCase()}</span></div>
        ))}
      </div>

      <div className="tile t-inst">
        <span className="mono dim">INSTRUMENTS</span>
        <div className="inst-row">
          <Dial value={energy} onChange={onEnergy} />
          <Meter energy={energy} />
          <button className="key" onClick={onPing} data-cursor="Ping"><span className="mono">PING</span><span className="mono dim">SPACE</span></button>
        </div>
      </div>

      <div className="tile t-graph">
        <div className="tile-h"><span className="mono dim">SIGNAL</span><span className="mono dim">LIVE · SIMULATED</span></div>
        <canvas ref={graph} style={{ width: "100%", height: 100 }} aria-hidden="true" />
      </div>

      <div className="tile t-tasks">
        <div className="tile-h"><span className="mono dim">TODAY</span><span className="mono dim">{tasks.filter((x) => x.d).length}/{tasks.length}</span></div>
        <ul>
          {tasks.map((x, i) => (
            <li key={x.t}>
              <button className={x.d ? "done" : ""} onClick={() => { setTasks((a) => a.map((y, k) => (k === i ? { ...y, d: !y.d } : y))); sfx.toggle(!x.d); }} data-cursor={x.d ? "Undo" : "Done"}>
                <i /><span>{x.t}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
