import { useMemo, useState } from "react";
import { sfx } from "../../lib/audio";
import { markRead, removeItem, useInbox } from "../../lib/handoff";
import { openDoc, patchQuill, removeDoc, useQuill } from "./quillStore";

const KIND = { note: "Note", letter: "Letter", rewrite: "Polished", voice: "Voice" } as const;
/** Everything saved, plus what other tools have sent to Quill. */
export function Library({ onOpen, onPolish }: { onOpen: () => void; onPolish: (text: string) => void }) {
  const [q] = useQuill(); const inbox = useInbox("quill");
  const [find, setFind] = useState(""); const [kind, setKind] = useState<string>("all");
  const docs = useMemo(() => q.docs.filter((d) => (kind === "all" || d.kind === kind) && (!find.trim() || (d.title + " " + d.body).toLowerCase().includes(find.trim().toLowerCase()))), [q.docs, find, kind]);
  return (
    <div>
      {inbox.length > 0 && (
        <section className="ql-card" style={{ marginBottom: 18 }}>
          <p className="ql-label"><i />Inbox · from other tools</p>
          <ul className="ql-inbox">{inbox.map((x) => (
            <li key={x.id} className={x.read ? "" : "new"}><span><b>{x.title}</b><small>from {x.from}{x.sample ? " · sample content" : ""} · {new Date(x.at).toLocaleString()}</small><em>{x.body.slice(0, 160)}{x.body.length > 160 ? "…" : ""}</em></span>
              <span className="ql-col"><button className="ql-btn sm" onClick={() => { markRead(x.id); patchQuill({ draft: x.body, draftTitle: x.title, openId: null }); sfx.qSheet(); onOpen(); }}>Open in Write</button><button className="ql-btn sm" onClick={() => { markRead(x.id); onPolish(x.body); }}>Polish</button><button className="ql-btn sm ghost" onClick={() => removeItem(x.id)}>Remove</button></span></li>
          ))}</ul>
        </section>
      )}
      <div className="ql-row" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        <input className="ql-search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search your documents" aria-label="Search documents" />
        <div className="ql-tabs sm">{["all", "note", "letter", "rewrite", "voice"].map((k) => <button key={k} className={kind === k ? "on" : ""} onClick={() => setKind(k)}>{k === "all" ? "All" : KIND[k as keyof typeof KIND]}</button>)}</div>
      </div>
      {docs.length === 0 ? <p className="ql-empty">{q.docs.length ? "No document matches." : "Nothing saved yet. Write something, polish a text or fill in a letter, then press Save."}</p> : (
        <div className="ql-docs">{docs.map((d) => (
          <article key={d.id} className="ql-docc">
            <em>{KIND[d.kind]} · {new Date(d.updated).toLocaleDateString()}</em><b>{d.title}</b><p>{d.body.slice(0, 150)}{d.body.length > 150 ? "…" : ""}</p>
            <div className="ql-row"><button className="ql-btn sm" onClick={() => { openDoc(d.id); sfx.qSheet(); onOpen(); }}>Open</button><button className="ql-btn sm ghost" onClick={() => { if (confirm(`Delete "${d.title}"? This cannot be undone.`)) removeDoc(d.id); }}>Delete</button></div>
          </article>
        ))}</div>
      )}
    </div>
  );
}
