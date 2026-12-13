import { useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { longDate } from "./data";
import type { VItem, VKind } from "./vaultStore";

type Props = { date: string; items: VItem[]; onAdd: (kind: VKind, text: string, meta?: string) => void; onDel: (id: string) => void };
const FILTERS: { id: "all" | VKind; label: string }[] = [{ id: "all", label: "All" }, { id: "note", label: "Notes" }, { id: "link", label: "Links" }, { id: "file", label: "Files" }, { id: "idea", label: "Ideas" }];
const GLYPH: Record<VKind, string> = {
  note: "M5 4h14v16H5zM8 9h8M8 13h8M8 17h5",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  file: "M7 3h7l5 5v13H7zM14 3v5h5",
  idea: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
};
const size = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Day vault: everything you want to keep with one date. Stored in this browser only. */
export function Vault({ date, items, onAdd, onDel }: Props) {
  const [f, setF] = useState<"all" | VKind>("all");
  const [kind, setKind] = useState<VKind>("note");
  const [text, setText] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const list = f === "all" ? items : items.filter((i) => i.kind === f);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    const k: VKind = /^https?:\/\//i.test(v) ? "link" : kind === "link" ? "note" : kind;
    onAdd(k, v);
    setText(""); sfx.paper(true);
  };
  return (
    <section className="kr-vault" aria-label={`Vault for ${longDate(date)}`}>
      <header>
        <div><p className="kr-eyebrow">Day vault</p><h3 className="kr-serif">Keep it with this day</h3></div>
        <span className="kr-count">{items.length}</span>
      </header>
      <div className="kr-seg" role="tablist" aria-label="Filter vault">
        {FILTERS.map((x) => <button key={x.id} role="tab" aria-selected={f === x.id} className={f === x.id ? "on" : ""} onClick={() => { setF(x.id); sfx.paper(false); }}>{x.label}</button>)}
      </div>
      <ul className="kr-vitems">
        {list.map((i) => (
          <li key={i.id} className={`v-${i.kind}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={GLYPH[i.kind]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div>
              {i.kind === "link" ? <a href={i.text} target="_blank" rel="noopener noreferrer">{i.meta ?? i.text.replace(/^https?:\/\//, "")}</a> : <p>{i.text}</p>}
              {i.meta && i.kind !== "link" && <small>{i.meta}</small>}
              <small>{new Date(i.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
            </div>
            <button className="kr-del" aria-label="Remove item" onClick={() => { sfx.paper(false); onDel(i.id); }}>×</button>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="kr-empty">Nothing here yet. Jot a note, paste a link, or attach a file.</p>}
      <form className="kr-vadd" onSubmit={submit}>
        <select value={kind} onChange={(e) => setKind(e.target.value as VKind)} aria-label="Item type"><option value="note">Note</option><option value="idea">Idea</option><option value="link">Link</option></select>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write something, or paste a link" aria-label="New vault item" />
        <button className="kr-btn brass" type="submit">Keep</button>
        <button className="kr-btn" type="button" onClick={() => file.current?.click()}>Attach</button>
        <input ref={file} type="file" hidden onChange={(e) => { const x = e.target.files?.[0]; if (x) { onAdd("file", x.name, `${size(x.size)} · name only, file not stored`); sfx.paper(true); } e.target.value = ""; }} />
      </form>
    </section>
  );
}
