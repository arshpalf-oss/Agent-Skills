import { sfx } from "../../lib/audio";
import type { Mark } from "./marks";
import { PIECES } from "./pieces";
import { KIND_LABEL, daysBetween, dueLabel, longDate, type Task } from "./data";

type Props = {
  date: string; today: string; tasks: Task[];
  onToggle: (id: string) => void; onOpen: (id: string) => void; onAdd: () => void;
  onCarry: (ids: string[]) => void; mark?: Mark; onMark: () => void;
};

const byTime = (a: Task, b: Task) => (a.time ?? "99").localeCompare(b.time ?? "99");

function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button className={`kr-sw ${on ? "on" : ""}`} role="checkbox" aria-checked={on} aria-label={label} onClick={(e) => { e.stopPropagation(); sfx.kClunk(!on); onChange(); }} />
  );
}

export function DaySheet({ date, today, tasks, onToggle, onOpen, onAdd, onCarry, mark, onMark }: Props) {
  const day = tasks.filter((t) => t.date === date).sort(byTime);
  const done = day.filter((t) => t.done).length;
  const pct = day.length ? done / day.length : 0;
  const past = daysBetween(today, date) < 0;
  // carry-over: anything unfinished from earlier days, shown on today's sheet only
  const carry = date === today ? tasks.filter((t) => t.date && daysBetween(t.date, today) > 0 && !t.done).sort(byTime) : [];
  
  const row = (t: Task, late = false) => (
    <li key={t.id} className={`kr-row ${t.done ? "done" : ""} ${late ? "late" : ""}`} onClick={() => onOpen(t.id)}>
      <Switch on={t.done} onChange={() => onToggle(t.id)} label={`Mark ${t.title} ${t.done ? "not done" : "done"}`} />
      <div className="kr-row-main">
        <span className="kr-row-title">{t.title}</span>
        <span className="kr-row-meta">
          <em className={`kr-kind k-${t.kind}`}>{KIND_LABEL[t.kind]}</em>{" · "}
          {t.subject} {t.time ? `· ${t.time}` : ""} {late && t.date ? `· ${dueLabel(t.date, today)}` : ""}
          {t.checklist.length > 0 && ` · ${t.checklist.filter((c) => c.done).length}/${t.checklist.length} steps`}
        </span>
      </div>
      <span className="kr-open" aria-hidden="true">Workbook ›</span>
    </li>
  );

  return (
    <section className="kr-day" aria-label={`Plan for ${longDate(date)}`}>
      <header className="kr-day-head">
        <div>
          <p className="kr-eyebrow">{date === today ? "Today" : past ? "Earlier" : "Ahead"}</p>
          <h2><em className="kr-serif">{longDate(date).split(" ")[0]}</em> {longDate(date).split(" ").slice(1).join(" ")}</h2>
        </div>
        <div className="kr-prog" title={`${done} of ${day.length} done`}><span>{done} of {day.length} done</span><i><b style={{ width: `${pct * 100}%` }} /></i></div>
      </header>

      <button className={`kr-markrow ${mark ? "has" : ""}`} onClick={onMark}>
        <b aria-hidden="true">{mark ? PIECES.find((x) => x.id === mark.piece)?.glyph : "+"}</b>
        <span>{mark ? mark.text : "Leave a bookmark on this day"}</span>
        <em>{mark ? "Edit" : "Pawn, knight, rook…"}</em>
      </button>

      <div className="kr-cols">
        <div>
          <h3 className="kr-h3">Planned</h3>
          <ul className="kr-list">{day.filter((t) => !t.done).map((t) => row(t))}</ul>
          {day.every((t) => t.done) && <p className="kr-empty">{day.length ? "Everything on this day is done." : "Nothing planned. Add a deadline or pull something from the backlog."}</p>}
        </div>
        <div>
          <h3 className="kr-h3">Done</h3>
          <ul className="kr-list">{day.filter((t) => t.done).map((t) => row(t))}</ul>
          {done === 0 && <p className="kr-empty">Nothing finished yet.</p>}
        </div>
      </div>

      {carry.length > 0 && (
        <div className="kr-carry">
          <div className="kr-carry-head">
            <h3 className="kr-h3">Carried over <span>{carry.length}</span></h3>
            <button className="kr-btn ghost" onClick={() => onCarry(carry.map((t) => t.id))}>Move all to today</button>
          </div>
          <ul className="kr-list">{carry.map((t) => row(t, true))}</ul>
        </div>
      )}
      <button className="kr-btn brass" onClick={onAdd}>+ Add a deadline</button>
    </section>
  );
}
