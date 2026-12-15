import { useState } from "react";
import { sfx } from "../../lib/audio";
import { longDate } from "./data";
import { addDayPage, useNotes } from "./notesStore";

/** Day tab panel: notebook pages linked to this date, one click to open them, or start a new page for the day. */
export function DayNotebook({ date, onOpen }: { date: string; onOpen: (page: number) => void }) {
  const [d, patch] = useNotes();
  const [topic, setTopic] = useState("");
  const [pick, setPick] = useState(false);
  const [page, setPage] = useState(0);
  const mine = d.links.filter((l) => l.date === date).sort((a, b) => a.page - b.page);
  const create = (e: React.FormEvent) => {
    e.preventDefault(); sfx.paper(true);
    const p = addDayPage(date, topic.trim(), longDate(date)); setTopic("");
    setTimeout(() => onOpen(p), 120);
  };
  const link = () => {
    sfx.kClunk(true);
    const t = (d.pages[page] ?? "").split("\n").find((l) => l.trim())?.trim().slice(0, 60) || `Page ${page + 1}`;
    patch((x) => ({ links: [...x.links, { id: Math.random().toString(36).slice(2, 9), page, date, title: t }] })); setPick(false);
  };
  return (
    <section className="kr-daynb" aria-label={`Notebook pages for ${longDate(date)}`}>
      <header>
        <div><p className="kr-eyebrow">Notebook</p><h3 className="kr-serif">Pages for this day</h3></div>
        <span className="kr-count">{mine.length}</span>
      </header>
      {mine.length > 0 ? (
        <ul className="kr-dnl">
          {mine.map((l) => (
            <li key={l.id}>
              <button onClick={() => { sfx.paper(true); onOpen(l.page); }}>
                <b>p.{l.page + 1}</b><span>{l.title}</span><em>Open in notebook ›</em>
              </button>
              <button className="kr-del" aria-label="Unlink page" onClick={() => { sfx.kTick(false); patch((x) => ({ links: x.links.filter((k) => k.id !== l.id) })); }}>×</button>
            </li>
          ))}
        </ul>
      ) : <p className="kr-empty">No notebook pages linked to this day yet.</p>}
      <form className="kr-dnf" onSubmit={create}>
        <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic for a new page, e.g. Corporate finance lecture" aria-label="Topic for a new page" />
        <button className="kr-btn brass" type="submit">+ New page</button>
        <button className="kr-btn ghost" type="button" onClick={() => setPick((v) => !v)}>Link existing</button>
      </form>
      {pick && (
        <div className="kr-dnf">
          <select value={page} onChange={(e) => setPage(+e.target.value)} aria-label="Page to link">{d.pages.map((p, i) => <option key={i} value={i}>{i + 1}. {(p.split("\n").find((l) => l.trim()) ?? "blank").slice(0, 40)}</option>)}</select>
          <button className="kr-btn" type="button" onClick={link}>Link</button>
        </div>
      )}
    </section>
  );
}
