import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { reducedMotion } from "../../lib/motion";
import { Balance3D } from "./Balance3D";
import { dueSoon } from "./Reminders";
import { FOCUS_SECONDS } from "./focus";
import { KIND_LABEL, MONTHS, WEEKDAYS, addDays, daysBetween, dueLabel, parse, type Task } from "./data";
import type { VItem } from "./vaultStore";

/** A tile that leans toward the pointer (CSS 3D), like the object cards in the feature shelf. */
export function Tile({ className = "", children, tilt = true }: { className?: string; children: ReactNode; tilt?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    if (!tilt || e.pointerType === "touch" || reducedMotion()) return;
    const r = el.current!.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.current!.style.transform = `perspective(900px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateZ(0)`;
    el.current!.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(0)}%`);
    el.current!.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const leave = () => { if (el.current) el.current.style.transform = ""; };
  return <div ref={el} className={`kr-tile ${className}`} onPointerMove={move} onPointerLeave={leave}>{children}</div>;
}

type Props = {
  today: string; tasks: Task[]; vault: VItem[];
  focus: { run: boolean; elapsed: number; start: () => void; pause: () => void; finish: () => void };
  paused: boolean;
  onOpen: (id: string) => void; onReminders: () => void; onDay: () => void; onCapture: (text: string) => void;
};

const pad = (n: number) => String(n).padStart(2, "0");

export function Today({ today, tasks, vault, focus, paused, onOpen, onReminders, onDay, onCapture }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
  const [cap, setCap] = useState("");
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  const d = parse(today);
  const day = tasks.filter((t) => t.date === today);
  const done = day.filter((t) => t.done).length;
  const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const next = tasks.filter((t) => !t.done && t.date && (t.date > today || (t.date === today && (t.time ?? "23:59") >= hhmm) || t.date < today)).sort((a, b) => (a.date! + (a.time ?? "")).localeCompare(b.date! + (b.time ?? "")))[0];
  const overdue = tasks.filter((t) => !t.done && t.date && t.date < today).length;

  let chip = "";
  if (next?.date) {
    const dd = daysBetween(today, next.date);
    if (dd === 0 && next.time) {
      const [h, m] = next.time.split(":").map(Number);
      const mins = h * 60 + m - (now.getHours() * 60 + now.getMinutes());
      chip = mins <= 0 ? "now" : mins < 60 ? `in ${mins} min` : `in ${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ""}`;
    } else chip = dueLabel(next.date, today).toLowerCase();
  }

  // this week, Monday to Sunday
  const mon = addDays(today, -((d.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => { const date = addDays(mon, i); const ts = tasks.filter((t) => t.date === date); return { date, n: ts.length, done: ts.filter((t) => t.done).length }; });
  const peak = Math.max(3, ...week.map((w) => w.n));

  const left = Math.max(0, FOCUS_SECONDS - focus.elapsed);
  const lit = Math.floor((focus.elapsed / FOCUS_SECONDS) * 60);
  const due = dueSoon(tasks, today);

  useEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".kr-tile", { opacity: 0, y: 26, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, stagger: 0.08, ease: "power3.out", clearProps: "transform,opacity" });
      gsap.fromTo(".kr-wbar i", { scaleY: 0 }, { scaleY: 1, duration: 0.8, stagger: 0.06, delay: 0.4, ease: "back.out(1.5)", transformOrigin: "bottom" });
      const c = { v: 0 };
      gsap.to(c, { v: d.getDate(), duration: 1.1, delay: 0.2, ease: "power3.out", onUpdate: () => { const el = root.current?.querySelector(".kr-bignum"); if (el) el.textContent = String(Math.round(c.v)); } });
    }, root.current!);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  return (
    <div className="kr-bento" ref={root}>
      <Tile className="t-date">
        <p className="kr-eyebrow">Today</p>
        <h2 className="kr-serif kr-wd">{WEEKDAYS[d.getDay()]}</h2>
        <div className="kr-bignum" aria-label={`Day ${d.getDate()}`}>{d.getDate()}</div>
        <p className="kr-mono kr-mo">{MONTHS[d.getMonth()]} {d.getFullYear()}</p>
        <div className="kr-livetime kr-mono">{hhmm}<span>:{pad(now.getSeconds())}</span></div>
        <div className="kr-prog"><span>{done} of {day.length} done today</span><i><b style={{ width: `${day.length ? (done / day.length) * 100 : 0}%` }} /></i></div>
        <button className="kr-link" onClick={onDay}>Open the dial ›</button>
      </Tile>

      <Tile className="t-next">
        <p className="kr-eyebrow">Next up{overdue > 0 ? ` · ${overdue} carried over` : ""}</p>
        {next ? (
          <>
            <h2 className="kr-serif kr-nexttitle">{next.title}</h2>
            <div className="kr-nextmeta">
              <span className={`kr-chip2 ${next.kind === "exam" ? "hot" : ""}`}>{chip}</span>
              <span>{KIND_LABEL[next.kind]} · {next.subject}{next.time ? ` · ${next.time}` : ""}</span>
            </div>
            <div className="kr-nextrow">
              <button className="kr-btn brass" onClick={() => { sfx.paper(true); onOpen(next.id); }}>Open workbook</button>
              {next.checklist.length > 0 && <span className="kr-mono kr-steps-n">{next.checklist.filter((c) => c.done).length}/{next.checklist.length} steps</span>}
            </div>
          </>
        ) : <h2 className="kr-serif kr-nexttitle">Nothing ahead. Enjoy it.</h2>}
      </Tile>

      <Tile className="t-focus">
        <Balance3D paused={paused} active={focus.run} />
        <div className="kr-fbody">
          <p className="kr-eyebrow">Focus session</p>
          <div className="kr-ftime kr-mono">{pad(Math.floor(left / 60))}:{pad(Math.floor(left % 60))}</div>
          <div className="kr-fticks" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <i key={i} className={i < lit ? "lit" : i % 5 === 0 ? "maj" : ""} />)}</div>
          <div className="kr-frow">
            {!focus.run ? <button className="kr-btn brass" onClick={() => { sfx.kWind(5); focus.start(); }}>{focus.elapsed > 0 ? "Resume" : "Start 25 min"}</button> : <button className="kr-btn" onClick={() => { sfx.kClunk(false); focus.pause(); }}>Pause</button>}
            {focus.elapsed > 0 && <button className="kr-btn ghost" onClick={() => { sfx.kChime(0.9); focus.finish(); }}>Stop and log</button>}
          </div>
        </div>
      </Tile>

      <Tile className="t-week">
        <p className="kr-eyebrow">This week</p>
        <div className="kr-wbars">
          {week.map((w, i) => (
            <button key={w.date} className={`kr-wbar ${w.date === today ? "today" : ""}`} onClick={() => { sfx.kTick(i % 2 === 0); onDay(); }} aria-label={`${w.date}: ${w.done} of ${w.n} done`}>
              <span className="kr-well"><i style={{ height: `${(w.n / peak) * 100}%` }}><b style={{ height: `${w.n ? (w.done / w.n) * 100 : 0}%` }} /></i></span>
              <em className="kr-mono">{"MTWTFSS"[i]}</em>
            </button>
          ))}
        </div>
      </Tile>

      <Tile className="t-rem">
        <p className="kr-eyebrow">Reminders</p>
        <div className="kr-remnum">{due.length}</div>
        <ul>{due.slice(0, 3).map((t) => <li key={t.id} onClick={() => onOpen(t.id)}><b>{t.title}</b><small>{dueLabel(t.date!, today)}</small></li>)}</ul>
        <button className="kr-link" onClick={onReminders}>See all ›</button>
      </Tile>

      <Tile className="t-cap" tilt={false}>
        <p className="kr-eyebrow">Quick capture · today's vault</p>
        <form onSubmit={(e) => { e.preventDefault(); if (cap.trim()) { onCapture(cap.trim()); setCap(""); } }}>
          <input value={cap} onChange={(e) => setCap(e.target.value)} placeholder="Thought, link or reminder to self" aria-label="Quick capture" />
          <button className="kr-btn brass" type="submit">Keep</button>
        </form>
        <ul className="kr-capl">{vault.slice(0, 3).map((v) => <li key={v.id}><em className="kr-mono">{v.kind}</em><span>{v.kind === "link" ? (v.meta ?? v.text) : v.text}</span></li>)}</ul>
      </Tile>
    </div>
  );
}
