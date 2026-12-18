import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { sendItem } from "../../lib/handoff";
import { SAMPLE_IN, SAMPLE_OUT, TONES, diff, polish, words, type Polished, type Tone } from "./quillData";
import { ToneDrum } from "./ToneDrum";
import { patchQuill, saveDoc } from "./quillStore";
import { aiReady, aiRewrite, useAI, type Answer } from "../../lib/ai";

type Tab = "result" | "compare" | "changes";
/** Broken English in, cleaned text out. The fixes are plain rules; a hand-written sample shows what a model will do later. */
export function Rewrite({ seed, onUse, onForge }: { seed: { text: string; n: number }; onUse: () => void; onForge: () => void }) {
  const [text, setText] = useState(seed.text); const [tone, setTone] = useState<Tone>("formal");
  const [name, setName] = useState(""); const [to, setTo] = useState("");
  const [res, setRes] = useState<Polished | null>(null); const [ranTone, setRanTone] = useState<Tone>("formal"); const [src, setSrc] = useState("");
  const [tab, setTab] = useState<Tab>("result"); const [sample, setSample] = useState(false); const [msg, setMsg] = useState("");
  const sheet = useRef<HTMLDivElement>(null);
  const aiS = useAI(); const aiOn = aiReady("quill", aiS); const [useAi, setUseAi] = useState(true); const [busy, setBusy] = useState(false); const [who, setWho] = useState<Answer | null>(null);
  useEffect(() => { if (seed.n) { setText(seed.text); setRes(null); } }, [seed.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2200); };
  const show = (r: Polished, a: Answer | null) => {
    setRes(r); setWho(a); setRanTone(tone); setSrc(text); setTab("result"); setSample(false); sfx.qBell();
    if (sheet.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(sheet.current, { y: 40, rotateX: -14, opacity: 0 }, { y: 0, rotateX: 0, opacity: 1, duration: 0.7, ease: "power3.out" });
  };
  const run = async () => {
    if (!text.trim() || busy) return;
    if (aiOn && useAi) {
      setBusy(true);
      try { const r = await aiRewrite(text, tone, { name, to }); show({ out: r.out, subject: r.subject, changes: [], hinglish: [] }, r.ans); setBusy(false); return; }
      catch (e) { flash(`AI failed: ${(e as Error).message.slice(0, 140)}. Used the rules instead.`); setBusy(false); }
    }
    show(polish(text, tone, { name, to }), null);
  };
  const out = sample ? SAMPLE_OUT[ranTone] : res?.out ?? "";
  const segs = useMemo(() => (res ? diff(src, res.out) : []), [res, src]);
  const stale = res && (src !== text || ranTone !== tone);
  const isSample = text.trim() === SAMPLE_IN;
  return (
    <div className="ql-rw">
      <section className="ql-card">
        <p className="ql-label"><i />Your text</p>
        <textarea className="ql-in" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste or type rough text here. Broken English and Hinglish are fine." aria-label="Text to polish" />
        <div className="ql-row" style={{ marginTop: 10 }}>
          <button className="ql-btn" onClick={() => { setText(SAMPLE_IN); sfx.qSheet(); }}>Use a sample</button>
          <span className="ql-sm">{words(text)} words</span>
        </div>
        <p className="ql-label" style={{ marginTop: 22 }}><i />Tone</p>
        <ToneDrum value={tone} onChange={setTone} />
        {tone === "email" && <div className="ql-grid2"><label className="ql-f">To (optional)<input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Prof. Sharma" /></label><label className="ql-f">Your name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Arsh" /></label></div>}
        <div className="ql-row" style={{ marginTop: 16 }}><button className="ql-btn ink big" disabled={!text.trim() || busy} onClick={() => void run()}>{busy ? "Rewriting…" : `Polish as ${TONES.find((t) => t.id === tone)!.name}`}</button>{aiOn && <label className="ql-sm" style={{ display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> Use AI</label>}</div>
        <p className="ql-note">{aiOn && useAi ? "AI is on: the model rewrites your text and can rephrase. It can also get things wrong, so read the result against your original in Compare. " : ""}Without AI this build uses plain rules, not a model. It fixes chat spellings, contractions, capitals, punctuation and some common slips, then applies the tone. It cannot rephrase or fix grammar that needs understanding.</p>
      </section>
      <section className="ql-card ql-out">
        <p className="ql-label"><i />Result</p>
        {!res ? <p className="ql-empty">Your polished text appears here, with a list of every change made.</p> : (
          <div ref={sheet} style={{ perspective: 1200 }}>
            <div className="ql-tabs sm" role="tablist">
              {(["result", "compare", "changes"] as Tab[]).map((t) => <button key={t} className={tab === t ? "on" : ""} onClick={() => { sfx.qSheet(); setTab(t); }}>{t === "result" ? "Result" : t === "compare" ? "Compare" : `Changes (${res.changes.length})`}</button>)}
            </div>
            {who && <p className="ql-note">Rewritten by {who.provider} · {who.model} · {(who.ms / 1000).toFixed(1)} s.</p>}
            {stale && <p className="ql-note warn">The text or tone changed since this result. Press Polish again.</p>}
            {tab === "result" && (<>
              {res.subject && <p className="ql-subj">Subject line: <b>{res.subject}</b></p>}
              <pre className="ql-res">{out}</pre>
              {sample && <p className="ql-note warn">Sample: written by hand for the built-in example, not produced from your text.</p>}
              {isSample && src === SAMPLE_IN && <button className="ql-btn sm" onClick={() => { sfx.qSheet(); setSample(!sample); }}>{sample ? "Show the rule-based result" : "Show the hand-written sample for this tone"}</button>}
            </>)}
            {tab === "compare" && <p className="ql-diff">{segs.map((s, i) => s.k === "same" ? <span key={i}>{s.t}</span> : s.k === "del" ? <del key={i}>{s.t}</del> : <ins key={i}>{s.t}</ins>)}</p>}
            {tab === "changes" && (who ? <p className="ql-empty">An AI rewrite has no change list. Open Compare to see what changed.</p> : res.changes.length ? <ul className="ql-chg">{res.changes.map((c, i) => <li key={i}><span>{c.from ? <del>{c.from}</del> : null}{c.from && c.to ? " → " : ""}{c.to ? <ins>{c.to}</ins> : null}</span><small>{c.why}</small></li>)}</ul> : <p className="ql-sm">Nothing needed changing.</p>)}
            {res.hinglish.length > 0 && <p className="ql-note">Hindi words left as they are: {res.hinglish.join(", ")}. Translating them needs a model.</p>}
            <div className="ql-row" style={{ marginTop: 14, flexWrap: "wrap" }}>
              <button className="ql-btn" onClick={() => { navigator.clipboard?.writeText(out).then(() => flash("Copied"), () => flash("Copy was blocked by the browser")); }}>Copy</button>
              <button className="ql-btn" onClick={() => { patchQuill({ draft: out, draftTitle: "", openId: null }); onUse(); }}>Edit in Write</button>
              <button className="ql-btn" onClick={() => { saveDoc({ title: `Polished (${ranTone})`, kind: "rewrite", body: out }); sfx.qBell(); flash("Saved to Library"); }}>Save</button>
              <button className="ql-btn" onClick={() => { sendItem({ from: "quill", to: "forge", title: `Polished (${ranTone})`, body: out }); sfx.qBell(); flash("Sent to Forge's inbox"); onForge(); }}>Send to Forge</button>
            </div>
            {msg && <p className="ql-toast">{msg}</p>}
          </div>
        )}
      </section>
    </div>
  );
}
