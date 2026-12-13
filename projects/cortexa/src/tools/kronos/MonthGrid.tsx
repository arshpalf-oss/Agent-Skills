import { sfx } from "../../lib/audio";
import { MONTHS, daysIn, iso, type Kind, type Task } from "./data";

type Props = { year: number; month: number; selected: string; today: string; tasks: Task[]; onSelect: (d: string) => void; onMonth: (n: number) => void };
const HEAD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MonthGrid({ year, month, selected, today, tasks, onSelect, onMonth }: Props) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((lead + daysIn(year, month)) / 7) * 7 }, (_, i) => {
    const n = i - lead + 1;
    return n < 1 || n > daysIn(year, month) ? null : iso(new Date(year, month, n));
  });
  const by = (d: string) => tasks.filter((t) => t.date === d);
  return (
    <section className="kr-grid" aria-label="Month">
      <header className="kr-grid-head">
        <button className="kr-btn ghost" onClick={() => onMonth(-1)} aria-label="Previous month">‹</button>
        <h2>{MONTHS[month]} {year}</h2>
        <button className="kr-btn ghost" onClick={() => onMonth(1)} aria-label="Next month">›</button>
      </header>
      <div className="kr-grid-days" role="grid">
        {HEAD.map((h) => <span key={h} className="kr-gh">{h}</span>)}
        {cells.map((d, i) => d ? (
          <button key={d} role="gridcell" className={`kr-cell ${d === selected ? "on" : ""} ${d === today ? "today" : ""}`} onClick={() => { sfx.kTick(i % 2 === 0); onSelect(d); }} aria-label={`${d}, ${by(d).length} tasks`}>
            <span className="kr-cell-n">{Number(d.slice(8))}</span>
            <span className="kr-dots">{by(d).slice(0, 4).map((t) => <i key={t.id} className={`k-${t.kind as Kind} ${t.done ? "off" : ""}`} />)}</span>
          </button>
        ) : <span key={`e${i}`} className="kr-cell empty" />)}
      </div>
    </section>
  );
}
