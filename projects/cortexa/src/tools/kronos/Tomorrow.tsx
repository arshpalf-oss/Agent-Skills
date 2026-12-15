import { useState } from "react";
import { sfx } from "../../lib/audio";
import { KIND_LABEL, addDays, longDate, type Slot, type Task } from "./data";

type Props = { today: string; tasks: Task[]; onMove: (id: string, date: string | null, slot?: Slot) => void; onOpen: (id: string) => void };
const SLOTS: { id: Slot; label: string; hint: string }[] = [
  { id: "morning", label: "Morning", hint: "Before noon" },
  { id: "afternoon", label: "Afternoon", hint: "Noon to 5" },
  { id: "evening", label: "Evening", hint: "After 5" },
];

/** Tomorrow's plan: drag backlog and carry-over into three slots, or use the buttons. */
export function Tomorrow({ today, tasks, onMove, onOpen }: Props) {
  const tm = addDays(today, 1);
  const [over, setOver] = useState<Slot | "pool" | null>(null);
  const planned = (s: Slot) => tasks.filter((t) => t.date === tm && (t.slot ?? "morning") === s);
  const pool = tasks.filter((t) => !t.done && (t.date === null || (t.date < today)));
  const drop = (e: React.DragEvent, slot: Slot | null) => {
    e.preventDefault(); setOver(null);
    const id = e.dataTransfer.getData("text/plain");
    if (!id) return;
    sfx.kClunk(true);
    onMove(id, slot ? tm : null, slot ?? undefined);
  };
  const card = (t: Task, extra?: React.ReactNode) => (
    <li key={t.id} className="kr-chip" draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; sfx.paper(true); }} onClick={() => onOpen(t.id)}>
      <span className={`kr-kind k-${t.kind}`}>{KIND_LABEL[t.kind]}</span>
      <b>{t.title}</b>
      <small>{t.subject}</small>
      {extra}
    </li>
  );
  return (
    <section className="kr-plan" aria-label="Tomorrow's plan">
      <header><p className="kr-eyebrow">Plan</p><h2>{longDate(tm)}</h2></header>
      <div className="kr-tm-grid">
        <div className={`kr-pool ${over === "pool" ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver("pool"); }} onDragLeave={() => setOver(null)} onDrop={(e) => drop(e, null)}>
          <h3 className="kr-h3">Backlog and carry-over <span>{pool.length}</span></h3>
          <ul>
            {pool.map((t) => card(t, <div className="kr-moves">{SLOTS.map((s) => <button key={s.id} className="kr-btn ghost" onClick={(e) => { e.stopPropagation(); sfx.kClunk(true); onMove(t.id, tm, s.id); }}>→ {s.label}</button>)}</div>))}
          </ul>
          {pool.length === 0 && <p className="kr-empty">Backlog is clear.</p>}
        </div>
        <div className="kr-slots">
          {SLOTS.map((s) => (
            <div key={s.id} className={`kr-slot ${over === s.id ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(s.id); }} onDragLeave={() => setOver(null)} onDrop={(e) => drop(e, s.id)}>
              <h3 className="kr-h3">{s.label} <span>{s.hint}</span></h3>
              <ul>{planned(s.id).map((t) => card(t, <button className="kr-del" aria-label={`Back to backlog: ${t.title}`} onClick={(e) => { e.stopPropagation(); sfx.paper(false); onMove(t.id, null); }}>×</button>))}</ul>
              {planned(s.id).length === 0 && <p className="kr-empty">Drop a task here</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
