import { useEffect, useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { sendItem } from "../../lib/handoff";
import { words, type Doc } from "./quillData";
import { KronosAdd } from "./KronosAdd";
import { editDoc, openDoc, patchQuill, saveDoc, snapshot, useQuill } from "./quillStore";

const ago = (iso: string) => { const m = Math.round((Date.now() - +new Date(iso)) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(iso).toLocaleDateString(); };
/** The writing desk: a scratch page or an open document, autosave, versions, counts and hand-offs. */
export function Write({ onPolish, onKronos, onForge }: { onPolish: (text: string) => void; onKronos: () => void; onForge: () => void }) {
  const [q, , save] = useQuill();
  const doc: Doc | undefined = q.docs.find((d) => d.id === q.openId);
  const body = doc ? doc.body : q.draft, title = doc ? doc.title : q.draftTitle;
  const [ver, setVer] = useState(false); const [kr, setKr] = useState(false); const [msg, setMsg] = useState("");
  const ta = useRef<HTMLTextAreaElement>(null); const last = useRef(0);
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2200); };
  useEffect(() => { const e = ta.current; if (e) { e.style.height = "0"; e.style.height = Math.max(380, e.scrollHeight) + "px"; } }, [body, doc?.id]);
  const set = (p: { body?: string; title?: string }) => { if (doc) editDoc(doc.id, p); else patchQuill((s) => ({ draft: p.body ?? s.draft, draftTitle: p.title ?? s.draftTitle })); };
  const keep = () => { const id = saveDoc({ title: title || "Untitled note", kind: "note", body }, "Saved"); patchQuill({ draft: "", draftTitle: "", openId: id }); sfx.qBell(); flash("Saved to Library"); };
  const wc = words(body), mins = Math.max(1, Math.round(wc / 200));
  return (
    <div className="ql-write">
      <div className="ql-sheetwrap">
        <div className="ql-paper">
          <input className="ql-title" value={title} onChange={(e) => set({ title: e.target.value })} placeholder="Title" aria-label="Title" />
          <textarea ref={ta} className="ql-body" value={body} placeholder="Start writing. Everything is saved on this device as you type." spellCheck
            onChange={(e) => { set({ body: e.target.value }); const t = performance.now(); if (t - last.current > 70) { last.current = t; sfx.qKey(); } }} />
        </div>
        <p className="ql-foot">{wc} words · {body.length} characters · about {mins} min to read · <b className={`sv ${save.state}`}>{save.state === "saved" ? "Saved on this device" : save.state === "saving" ? "Saving…" : "Could not save: storage is full or blocked"}</b></p>
      </div>
      <aside className="ql-side">
        <p className="ql-label"><i />{doc ? "Document" : "Scratch page"}</p>
        <div className="ql-col">
          <button className="ql-btn ink" disabled={!body.trim()} onClick={() => { sfx.qStamp(); onPolish(body); }}>Polish this text</button>
          {!doc && <button className="ql-btn" disabled={!body.trim()} onClick={keep}>Save to Library</button>}
          {doc && <button className="ql-btn" onClick={() => { snapshot(doc.id, "Saved version"); sfx.qStamp(); flash("Version saved"); }}>Save a version</button>}
          {doc && <button className="ql-btn" onClick={() => setVer(!ver)}>{ver ? "Hide" : "Show"} versions ({doc.versions.length})</button>}
          <button className="ql-btn" disabled={!body.trim()} onClick={() => { navigator.clipboard?.writeText(body).then(() => flash("Copied"), () => flash("Copy was blocked by the browser")); }}>Copy text</button>
          <button className="ql-btn" disabled={!body.trim()} onClick={() => { sendItem({ from: "quill", to: "forge", title: title || "Untitled", body }); sfx.qBell(); flash("Sent to Forge's inbox"); onForge(); }}>Send to Forge</button>
          <button className="ql-btn" disabled={!body.trim()} onClick={() => setKr(true)}>Add a reminder to Kronos</button>
          <button className="ql-btn" onClick={() => window.print()}>Print / PDF</button>
          {(doc || body) && <button className="ql-btn ghost" onClick={() => { openDoc(null); patchQuill({ draft: "", draftTitle: "" }); sfx.qSheet(); }}>New page</button>}
        </div>
        {msg && <p className="ql-toast">{msg}</p>}
        {ver && doc && (
          <ul className="ql-ver">
            {doc.versions.length === 0 && <li className="ql-sm">No versions yet.</li>}
            {doc.versions.map((v) => <li key={v.id}><span>{v.label} · {ago(v.at)}<small>{v.body.slice(0, 60) || "(empty)"}</small></span><button className="ql-btn sm" onClick={() => { snapshot(doc.id, "Before restore"); editDoc(doc.id, { body: v.body }); sfx.qSheet(); }}>Restore</button></li>)}
          </ul>
        )}
      </aside>
      {kr && <KronosAdd title={title || body.split("\n")[0]} onClose={() => setKr(false)} onKronos={onKronos} />}
    </div>
  );
}
