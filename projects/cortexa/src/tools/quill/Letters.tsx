import { useState } from "react";
import { sfx } from "../../lib/audio";
import { sendItem } from "../../lib/handoff";
import { TEMPLATES } from "./quillData";
import { patchQuill, saveDoc } from "./quillStore";

/** Letter templates as a fan of paper sheets. Pick one, fill the fields, watch the letter write itself. */
export function Letters({ onUse, onForge }: { onUse: () => void; onForge: () => void }) {
  const [id, setId] = useState<string | null>(null);
  const [v, setV] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const t = TEMPLATES.find((x) => x.id === id);
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2200); };
  if (!t) return (
    <div className="ql-fan" role="list">
      {TEMPLATES.map((x, i) => (
        <button key={x.id} role="listitem" className="ql-sheetcard" style={{ ["--i" as string]: i, ["--n" as string]: TEMPLATES.length }} onClick={() => { sfx.qSheet(); setId(x.id); setV({}); }}>
          <em>{String(i + 1).padStart(2, "0")}</em><b>{x.name}</b><small>{x.blurb}</small><span aria-hidden="true">{x.fields.length} fields</span>
        </button>
      ))}
    </div>
  );
  const text = t.make(v);
  const filled = t.fields.filter((f) => v[f.k]?.trim()).length;
  return (
    <div className="ql-rw">
      <section className="ql-card">
        <p className="ql-label"><i />{t.name}</p>
        <div className="ql-form">
          {t.fields.map((f) => <label key={f.k} className="ql-f">{f.label}{f.long ? <textarea value={v[f.k] ?? ""} placeholder={f.ph} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} rows={2} /> : <input value={v[f.k] ?? ""} placeholder={f.ph} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />}</label>)}
        </div>
        <div className="ql-row" style={{ marginTop: 12 }}><button className="ql-btn" onClick={() => { sfx.qSheet(); setId(null); }}>All templates</button><span className="ql-sm">{filled} of {t.fields.length} filled. Empty fields show as [brackets].</span></div>
      </section>
      <section className="ql-card ql-out">
        <p className="ql-label"><i />Letter</p>
        <div className="ql-letter"><pre>{text}</pre></div>
        <div className="ql-row" style={{ marginTop: 14, flexWrap: "wrap" }}>
          <button className="ql-btn" onClick={() => { navigator.clipboard?.writeText(text).then(() => flash("Copied"), () => flash("Copy was blocked by the browser")); }}>Copy</button>
          <button className="ql-btn" onClick={() => { patchQuill({ draft: text, draftTitle: t.name, openId: null }); onUse(); }}>Edit in Write</button>
          <button className="ql-btn" onClick={() => { saveDoc({ title: t.name, kind: "letter", body: text }); sfx.qBell(); flash("Saved to Library"); }}>Save</button>
          <button className="ql-btn" onClick={() => { sendItem({ from: "quill", to: "forge", title: t.name, body: text }); sfx.qBell(); flash("Sent to Forge's inbox"); onForge(); }}>Send to Forge</button>
          <button className="ql-btn" onClick={() => window.print()}>Print / PDF</button>
        </div>
        {msg && <p className="ql-toast">{msg}</p>}
        <p className="ql-note">Templates are plain fill-in text written by hand. Check names, dates and the tone before you send.</p>
      </section>
    </div>
  );
}
