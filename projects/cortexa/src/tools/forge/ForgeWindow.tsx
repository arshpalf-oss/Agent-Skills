import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { markRead, removeItem, useInbox } from "../../lib/handoff";
import type { Tool } from "../../lib/tools";
import { useStudy } from "../study/studyStore";
import { useQuill } from "../quill/quillStore";
import "./forge.css";
import { FORMATS, THEMES, count, kronosTable, lectureOutline, parseOutline, practiceOutline, proseOutline, slug, type Format, type Source, type ThemeId } from "./forgeData";
import type { Built, Card, Size } from "./builders";
import { interpret } from "./chat";
import { FormatRing } from "./FormatRing";
import { Press } from "./Press";
import { Bench3D } from "./Bench3D";
import { Deck3D } from "./Deck3D";
import { aiOutline, aiReady, useAI } from "../../lib/ai";
import { AIChip } from "../../components/AIChip";
import { TEMPLATES } from "./templates";
import { addSection, duplicateSection, lint, moveSection, numberSections, removeSection, sectionTitles, stats } from "./outlineTools";

type Saved = { id: string; name: string; text: string; at: string };
const loadSaved = (): Saved[] => { try { return JSON.parse(localStorage.getItem("axiom-forge-v1") ?? "[]") as Saved[]; } catch { return []; } };
function Cubes() {
  const cubes = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ i, x: (i * 37 + 11) % 100, y: (i * 53 + 7) % 100, s: 22 + ((i * 19) % 44), d: 16 + ((i * 7) % 18), dl: -((i * 5) % 14) })), []);
  return <div className="fg-cubes" aria-hidden="true">{cubes.map((c) => <div key={c.i} className="fg-cube" style={{ left: c.x + "%", top: c.y + "%", ["--s" as string]: c.s + "px", animationDuration: c.d + "s", animationDelay: c.dl + "s" }}>{[0, 1, 2, 3, 4, 5].map((f) => <i key={f} />)}</div>)}</div>;
}

type Hist = { id: number; name: string; url: string; note: string; size: number };
type Msg = { who: "you" | "forge"; text: string };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = () => { try { return sessionStorage.getItem("axiom-forge-intro") === "1"; } catch { return false; } };
const SAMPLE = "# Weekly plan\nA sample outline\n\n## Goals\n- Finish the marketing notes\n- Revise Corporate Finance\n> Say this out loud first\n\n## Hours\n| Day | Hours |\n| Mon | 3 |\n| Tue | 2 |\n| Wed | 4 |";

function Num({ v }: { v: number }) {
  const r = useRef<HTMLElement>(null); const o = useRef({ n: 0 });
  useEffect(() => { const el = r.current; if (!el) return; if (reduced()) { el.textContent = String(v).padStart(2, "0"); return; } const t = gsap.to(o.current, { n: v, duration: 0.6, ease: "power2.out", onUpdate: () => { el.textContent = String(Math.round(o.current.n)).padStart(2, "0"); } }); return () => { t.kill(); }; }, [v]);
  return <b ref={r}>00</b>;
}

export default function ForgeWindow({ onBack, onSwitch }: { tool: Tool; onBack: () => void; onSwitch: (id: Tool["id"]) => void }) {
  const [text, setTextRaw] = useState(SAMPLE);
  const undo = useRef<{ past: string[]; future: string[]; t: number }>({ past: [], future: [], t: 0 }); const [, bump] = useState(0);
  const setText = (t: string, co = false) => { if (t === text) return; const h = undo.current; if (!(co && Date.now() - h.t < 700)) { h.past.push(text); if (h.past.length > 80) h.past.shift(); } h.t = Date.now(); h.future = []; setTextRaw(t); bump((n) => n + 1); };
  const doUndo = () => { const h = undo.current, p = h.past.pop(); if (p === undefined) return; h.future.push(text); setTextRaw(p); sfx.fCrank(1); bump((n) => n + 1); };
  const doRedo = () => { const h = undo.current, n = h.future.pop(); if (n === undefined) return; h.past.push(text); setTextRaw(n); sfx.fCrank(3); bump((x) => x + 1); };
  const [fileName, setFileName] = useState(""); const [saved, setSaved] = useState<Saved[]>(loadSaved); const [view, setView] = useState<"deck" | "cards">("deck");
  useEffect(() => { try { localStorage.setItem("axiom-forge-v1", JSON.stringify(saved)); } catch { /* ignore */ } }, [saved]);
  const [fmt, setFmt] = useState<Format>("pptx");
  const [theme, setTheme] = useState<ThemeId>("graphite");
  const [totals, setTotals] = useState(true);
  const [card, setCard] = useState<Card>("points"); const [size, setSize] = useState<Size>("square");
  const [revise, setRevise] = useState(false);
  const [hist, setHist] = useState<Hist[]>([]);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const [muted, setMuted] = useState(sfx.muted);
  const [intro, setIntro] = useState(() => !seen() && !reduced());
  const [msgs, setMsgs] = useState<Msg[]>([{ who: "forge", text: "Tell me what to make, for example: \"make a deck from my Corporate Finance notes\". Without an AI channel I only reshape content you already have. With one (AI chip, top right) I can also draft and edit outlines." }]);
  const [ask, setAsk] = useState("");
  const [fireN, setFireN] = useState(0);
  const aiS = useAI(); const aiOn = aiReady("forge", aiS); const [thinking, setThinking] = useState(false);
  const [group, setGroup] = useState<Source["group"] | "Templates" | "Saved">("Study");
  const [study] = useStudy(); const [quill] = useQuill();
  const inbox = useInbox("forge");
  const root = useRef<HTMLDivElement>(null); const file = useRef<HTMLInputElement>(null); const pending = useRef<(() => void) | null>(null); const job = useRef<Promise<void>>(Promise.resolve()); const hid = useRef(0);
  const [kt, setKt] = useState<string | null>(() => kronosTable());
  const doc = useMemo(() => parseOutline(text), [text]);
  const c = count(doc);

  const sources = useMemo<Source[]>(() => {
    const s: Source[] = [];
    for (const i of inbox) s.push({ id: "i" + i.id, group: "Inbox", label: i.title, sub: `from ${i.from}${i.sample ? " · sample" : ""}`, text: proseOutline(i.title, i.body) });
    for (const l of study.lectures) {
      s.push({ id: "n" + l.id, group: "Study", label: `${l.subject}: ${l.title}`, sub: l.date + (revise ? " · revision" : ""), text: lectureOutline(l, revise) });
      s.push({ id: "p" + l.id, group: "Study", label: `${l.subject}: ${l.title}`, sub: "practice questions", text: practiceOutline(l) });
    }
    if (kt) s.push({ id: "k", group: "Kronos", label: "Kronos schedule", sub: "dated items as a table", text: kt });
    for (const d of quill.docs) s.push({ id: "q" + d.id, group: "Quill", label: d.title || "Untitled", sub: d.kind, text: proseOutline(d.title || "Untitled", d.body) });
    return s;
  }, [inbox, study.lectures, kt, quill.docs, revise]);

  useEffect(() => {
    if (!intro) return;
    const ctx = gsap.context(() => {
      gsap.set(".fg-top,.fg-main", { opacity: 0 });
      gsap.timeline({ onComplete: () => { try { sessionStorage.setItem("axiom-forge-intro", "1"); } catch { /* ignore */ } setIntro(false); } })
        .fromTo(".fg-i-word", { y: -160, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power4.in" }, 0.1)
        .call(() => sfx.fPress(), undefined, 0.55)
        .fromTo(".fg-i-bar", { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "expo.out" }, 0.55)
        .to(".fg-intro", { yPercent: -100, duration: 0.7, ease: "expo.inOut" }, 1.3)
        .to(".fg-top,.fg-main", { opacity: 1, duration: 0.5 }, 1.6);
    }, root.current!);
    return () => ctx.revert();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const load = (s: Source) => { sfx.fClank(); setText(s.text); if (s.id[0] === "i") markRead(s.id.slice(1)); };

  const forge = useCallback(async (f: Format | "all" = fmt) => {
    setErr(""); setBusy(true); setFireN((n) => n + 1); sfx.fClank();
    try {
      const b = await import("./builders"); const d = parseOutline(text);
      const one = (x: Format): Promise<Built> => x === "pptx" ? b.buildPptx(d, theme) : x === "docx" ? b.buildDocx(d, theme) : x === "xlsx" ? b.buildXlsx(d, theme, totals) : x === "pdf" ? b.buildPdf(d, theme) : b.buildPng(d, theme, card, size);
      const base = fileName.trim() ? slug(fileName) : "";
      let blob: Blob, name: string, note: string;
      if (f === "all") {
        const { default: JSZip } = await import("jszip"); const z = new JSZip();
        for (const x of ["pptx", "docx", "xlsx", "pdf", "png"] as Format[]) { const o = await one(x); z.file(base ? `${base}.${x}` : o.name, o.blob); }
        blob = await z.generateAsync({ type: "blob", compression: "DEFLATE" }); name = `${base || slug(d.title)} all formats.zip`; note = "5 files in one zip";
      } else { const o = await one(f); blob = o.blob; name = base ? `${base}.${o.name.split(".").pop()}` : o.name; note = o.note; }
      const url = URL.createObjectURL(blob);
      setHist((h) => [{ id: ++hid.current, name, url, note, size: blob.size }, ...h].slice(0, 12));
      pending.current = () => { const a = document.createElement("a"); a.href = url; a.download = name; a.click(); };
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not build the file."); pending.current = null; }
  }, [fmt, text, theme, totals, card, size, fileName]);

  const run = (f: Format | "all" = fmt) => { if (busy) return; if (f !== "all") setFmt(f); job.current = forge(f); };
  const runRef = useRef(run); runRef.current = run;
  const draft = async (instruction: string, then?: Format) => {
    if (thinking) return; setThinking(true); sfx.fCrank(2);
    try {
      const r = await aiOutline(instruction, text === SAMPLE ? "" : text);
      setText(r.out); if (then) setFmt(then); sfx.fDing();
      setMsgs((m) => [...m, { who: "forge" as const, text: `Done by ${r.ans.provider} (${r.ans.model}) in ${(r.ans.ms / 1000).toFixed(1)} s. AI can be wrong: check the facts, and anything marked [check this]. Undo restores the previous outline.${then ? " Building now." : ""}` }].slice(-14));
      if (then) setTimeout(() => runRef.current(then), 120);
    } catch (e) { setMsgs((m) => [...m, { who: "forge" as const, text: `AI request failed: ${(e as Error).message.slice(0, 260)}` }].slice(-14)); }
    setThinking(false);
  };
  const finished = () => { void job.current.then(() => { setBusy(false); pending.current?.(); pending.current = null; }); };

  const send = () => {
    const q = ask.trim(); if (!q) return; setAsk(""); sfx.fCrank(1);
    const tm = /\b(template|start from|use the)\b/i.test(q) ? TEMPLATES.find((t) => q.toLowerCase().includes(t.name.toLowerCase()) || q.toLowerCase().includes(t.id)) : undefined;
    if (tm) { setText(tm.text); setFmt(tm.fmt); setMsgs((m) => [...m, { who: "you" as const, text: q }, { who: "forge" as const, text: `Loaded the ${tm.name} template. The [brackets] are placeholders for you to fill in. I did not write them.` }].slice(-14)); return; }
    const p = interpret(q, sources);
    if (!p.source && aiOn) { setMsgs((m) => [...m, { who: "you" as const, text: q }, { who: "forge" as const, text: "Working on it…" }].slice(-14)); void draft(q, /\b(make|build|create|forge|generate|export|turn|convert|give|download)\b/i.test(q) ? p.format : undefined); return; }
    const out: Msg[] = [{ who: "you", text: q }, { who: "forge", text: p.reply }];
    if (p.source) { setText(p.source.text); if (p.source.id[0] === "i") markRead(p.source.id.slice(1)); }
    if (p.skeleton) setText(p.skeleton);
    if (p.limit && p.source) { const d = parseOutline(p.source.text); const keep = d.blocks.slice(0, p.limit); const lines = p.source.text.split("\n"); const idx = lines.reduce<number[]>((a, l, i) => (l.startsWith("## ") ? [...a, i] : a), []); if (idx[p.limit] !== undefined && keep.length) setText(lines.slice(0, idx[p.limit]).join("\n")); }
    if (p.format) setFmt(p.format);
    setMsgs((m) => [...m, ...out].slice(-14));
    if (p.build && p.format) setTimeout(() => runRef.current(p.format!), 120);
  };

  const upload = (f: File | undefined) => {
    if (!f) return; if (f.size > 1_000_000) { setErr("That file is over 1 MB. Forge reads plain text and Markdown only."); return; }
    if (!/\.(txt|md|markdown|csv)$/i.test(f.name)) { setErr("Forge reads .txt, .md and .csv files. For other types, paste the text."); return; }
    const r = new FileReader(); r.onload = () => {
      const t = String(r.result ?? "");
      if (/\.csv$/i.test(f.name)) { const rows = t.split(/\r?\n/).filter(Boolean).slice(0, 200).map((l) => "| " + l.split(",").map((x) => x.replace(/^"|"$/g, "").trim()).join(" | ") + " |"); setText(`# ${slug(f.name.replace(/\.csv$/i, ""))}\nFrom an uploaded CSV\n\n## Data\n${rows.join("\n")}`); }
      else setText(/^#{1,2}\s/m.test(t) ? t : proseOutline(slug(f.name.replace(/\.\w+$/, "")), t));
      sfx.fClank(); setErr("");
    }; r.readAsText(f);
  };

  const groups: (Source["group"] | "Templates" | "Saved")[] = ["Study", "Inbox", "Kronos", "Quill", "Templates", "Saved"];
  const list = sources.filter((s) => s.group === group);
  const st = useMemo(() => stats(doc), [doc]); const warns = useMemo(() => lint(doc), [doc]); const titles = useMemo(() => sectionTitles(text), [text]);
  const doSave = () => { const name = window.prompt("Name this outline", doc.title || "Untitled"); if (!name) return; setSaved((x) => [{ id: Math.random().toString(36).slice(2, 8), name: name.slice(0, 60), text, at: new Date().toISOString() }, ...x].slice(0, 30)); sfx.fDing(); };
  const copy = () => { void navigator.clipboard?.writeText(text).then(() => setErr(""), () => setErr("Copy was blocked by the browser.")); sfx.fCrank(2); };
  const dlMd = () => { const u = URL.createObjectURL(new Blob([text], { type: "text/markdown" })); const a = document.createElement("a"); a.href = u; a.download = slug(doc.title) + ".md"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  const fm = FORMATS.find((f) => f.id === fmt)!;
  const [nonLatin, setNonLatin] = useState(false);
  useEffect(() => { if (fmt === "pdf") void import("./builders").then((b) => setNonLatin(b.hasNonLatin(doc))); else setNonLatin(false); }, [fmt, doc]);
  const toggle = () => { sfx.setMuted(!muted); setMuted(!muted); };
  const kb = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");

  return (
    <div className="fg" ref={root} data-theme={theme} onPointerMove={(e) => {
      const r = root.current; if (!r || reduced()) return;
      r.style.setProperty("--px", String(Math.round((e.clientX / innerWidth - 0.5) * -24))); r.style.setProperty("--py", String(Math.round((e.clientY / innerHeight - 0.5) * -24)));
      const el = (e.target as HTMLElement).closest<HTMLElement>(".fg-pc,.fg-srcb,.fg-hist li");
      if (el) { const b = el.getBoundingClientRect(); el.style.setProperty("--ry", String(((e.clientX - b.left) / b.width - 0.5) * 14) + "deg"); el.style.setProperty("--rx", String(-((e.clientY - b.top) / b.height - 0.5) * 14) + "deg"); }
    }} onPointerOut={(e) => { const el = (e.target as HTMLElement).closest<HTMLElement>(".fg-pc,.fg-srcb,.fg-hist li"); if (el) { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); } }}>
      <Cubes />
      <header className="fg-top">
        <button className="fg-back" onClick={onBack}>← Home</button>
        <span className="fg-brand">FORGE</span>
        <span className="fg-sp" />
        <button className="fg-link" onClick={() => onSwitch("kronos")}>Kronos</button>
        <button className="fg-link" onClick={() => onSwitch("quill")}>Quill</button>
        <AIChip task="forge" className="fg-aichip" />
        <button className="fg-snd" onClick={toggle} aria-pressed={!muted}>{muted ? "Sound off" : "Sound on"}</button>
      </header>
      <section className="fg-hero" aria-label="Forge bench">
        <Bench3D fmt={fmt} theme={theme} fire={fireN} />
        <div className="fg-hud l"><small>SECTIONS</small><Num v={c.blocks} /><small>POINTS</small><Num v={c.bullets} /><small>WORDS</small><Num v={st.words} /></div>
        <div className="fg-hud r"><small>OUTPUT</small><b>.{fm.ext}</b><small>MADE</small><Num v={hist.length} /></div>
        <div className="fg-hazard" />
      </section>
      <main className="fg-main">
        <section className="fg-col fg-src" aria-label="Sources">
          <h2>Sources</h2>
          <div className="fg-tabs">{groups.map((g) => <button key={g} className={g === group ? "on" : ""} onClick={() => { sfx.fCrank(0); setGroup(g); if (g === "Kronos") setKt(kronosTable()); }}>{g}{g === "Inbox" && inbox.filter((x) => !x.read).length ? <b>{inbox.filter((x) => !x.read).length}</b> : null}</button>)}</div>
          {group === "Study" && <label className="fg-chk"><input type="checkbox" checked={revise} onChange={(e) => setRevise(e.target.checked)} /> Revision lines only (★ ●)</label>}
          {group === "Templates" && <ul className="fg-list">{TEMPLATES.map((t) => <li key={t.id}><button className="fg-srcb" onClick={() => { sfx.fClank(); setText(t.text); setFmt(t.fmt); }}><b>{t.name}</b><small>.{t.fmt} · {t.blurb}</small></button></li>)}</ul>}
          {group === "Saved" && <><button className="fg-btn" onClick={doSave}>Save current outline</button><ul className="fg-list">{saved.length === 0 && <li className="fg-empty">Nothing saved yet. Saved outlines stay in this browser only.</li>}{saved.map((x) => <li key={x.id}><button className="fg-srcb" onClick={() => { sfx.fClank(); setText(x.text); }}><b>{x.name}</b><small>{new Date(x.at).toLocaleDateString()}</small></button><button className="fg-x" aria-label="Delete saved outline" onClick={() => setSaved((a) => a.filter((y) => y.id !== x.id))}>×</button></li>)}</ul></>}
          {group !== "Templates" && group !== "Saved" && <ul className="fg-list">
            {list.length === 0 && <li className="fg-empty">{group === "Inbox" ? "Nothing sent yet. Use Send to Forge in Scout or Quill." : group === "Kronos" ? "No dated Kronos items yet." : group === "Quill" ? "No Quill documents saved yet." : "No lectures yet. Record one in Study."}</li>}
            {list.map((s) => <li key={s.id}><button className="fg-srcb" onClick={() => load(s)}><b>{s.label}</b><small>{s.sub}</small></button>{s.group === "Inbox" && <button className="fg-x" aria-label="Remove from inbox" onClick={() => removeItem(s.id.slice(1))}>×</button>}</li>)}
          </ul>}
          <div className="fg-row"><button className="fg-btn ghost" onClick={() => file.current?.click()}>Upload .txt .md .csv</button><button className="fg-btn ghost" onClick={() => setText(SAMPLE)}>Sample</button></div>
          <input ref={file} type="file" accept=".txt,.md,.markdown,.csv,text/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
        </section>

        <section className="fg-col fg-mid" aria-label="Outline">
          <h2>Outline <small>{c.blocks} section{c.blocks === 1 ? "" : "s"} · {c.bullets} point{c.bullets === 1 ? "" : "s"} · {c.tables} table{c.tables === 1 ? "" : "s"}</small></h2>
          <div className="fg-tools" role="toolbar" aria-label="Outline tools">
            <button onClick={doUndo} disabled={!undo.current.past.length}>Undo</button><button onClick={doRedo} disabled={!undo.current.future.length}>Redo</button>
            <button onClick={() => setText(numberSections(text))}>Number</button><button onClick={() => setText(addSection(text))}>+ Section</button>
            {aiOn && <><button onClick={() => void draft("Improve the wording and make every point clearer. Keep the same structure.")} disabled={thinking}>AI improve</button><button onClick={() => void draft("Shorten every point to under 80 characters without losing meaning.")} disabled={thinking}>AI shorten</button><button onClick={() => void draft("Add a speaker note (a line starting with >) to every section.")} disabled={thinking}>AI notes</button></>}<button onClick={copy}>Copy</button><button onClick={dlMd}>.md</button><button onClick={doSave}>Save</button><button onClick={() => { if (!text.trim() || window.confirm("Clear the outline?")) setText(""); }}>Clear</button>
          </div>
          <textarea className="fg-ta" value={text} spellCheck={false} onChange={(e) => setText(e.target.value, true)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); run(); } }} aria-label="Outline text" />
          <p className="fg-help"># title · ## section · - point (or ★ ● ○) · &gt; speaker note · | a | b | table row · Ctrl+Enter forges</p>
          <div className="fg-stats"><span><b>{st.words}</b> words</span><span><b>{st.slides}</b> slides</span><span><b>{st.talk}</b> min talk</span><span><b>{warns.length}</b> notes</span></div>
          {warns.length > 0 && <ul className="fg-lint">{warns.slice(0, 5).map((w, i) => <li key={i}>{w}</li>)}</ul>}
          {titles.length > 0 && <ol className="fg-rail" aria-label="Sections">{titles.map((t, i) => <li key={i}><span>{t}</span><button aria-label={`Move ${t} up`} onClick={() => setText(moveSection(text, i, -1))}>↑</button><button aria-label={`Move ${t} down`} onClick={() => setText(moveSection(text, i, 1))}>↓</button><button aria-label={`Duplicate ${t}`} onClick={() => setText(duplicateSection(text, i))}>⧉</button><button aria-label={`Delete ${t}`} onClick={() => setText(removeSection(text, i))}>×</button></li>)}</ol>}
          <div className="fg-vtabs"><button className={view === "deck" ? "on" : ""} onClick={() => setView("deck")}>3D deck</button><button className={view === "cards" ? "on" : ""} onClick={() => setView("cards")}>Cards</button></div>
          {view === "deck" ? <Deck3D doc={doc} theme={theme} /> : <div className="fg-prev">{doc.blocks.slice(0, 12).map((b, i) => <article key={i} className="fg-pc" style={{ ["--i" as string]: i }}><h4>{b.heading}</h4>{b.bullets.slice(0, 3).map((x, k) => <p key={k}>{x}</p>)}{b.table && <small>table · {b.table.length} rows</small>}</article>)}{doc.blocks.length > 12 && <small>+{doc.blocks.length - 12} more</small>}</div>}
        </section>

        <section className="fg-col fg-out" aria-label="Output">
          <h2>Output</h2>
          <FormatRing value={fmt} onChange={setFmt} />
          <div className="fg-chips">{(Object.keys(THEMES) as ThemeId[]).map((t) => <button key={t} className={t === theme ? "on" : ""} onClick={() => setTheme(t)}><i style={{ background: "#" + THEMES[t].bg, borderColor: "#" + THEMES[t].acc }} />{t}</button>)}</div>
          {fmt === "xlsx" && <label className="fg-chk"><input type="checkbox" checked={totals} onChange={(e) => setTotals(e.target.checked)} /> Add SUM totals to number columns</label>}
          {fmt === "png" && <div className="fg-row">
            <select value={card} onChange={(e) => setCard(e.target.value as Card)} aria-label="Card kind"><option value="points">Points card</option><option value="highlight">Highlight card</option><option value="poster">Poster</option></select>
            <select value={size} onChange={(e) => setSize(e.target.value as Size)} aria-label="Card size"><option value="square">Square 1080</option><option value="portrait">Portrait 1080×1350</option><option value="wide">Wide 1920×1080</option></select></div>}
          {nonLatin && <p className="fg-warn">This text has characters (such as Hindi) that the PDF font cannot draw. Use DOCX or PNG for it.</p>}
          {err && <p className="fg-warn" role="alert">{err}</p>}
          <input className="fg-fn" value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="File name (optional)" aria-label="File name" maxLength={60} />
          <button className="fg-go" disabled={busy || !doc.blocks.length} onClick={() => run()}>Forge it · .{fm.ext}</button>
          <button className="fg-btn ghost" disabled={busy || !doc.blocks.length} onClick={() => run("all")}>Forge all 5 · .zip</button>
          {!doc.blocks.length && <p className="fg-help">Add at least one ## section.</p>}
          <h3>Made this session</h3>
          <ul className="fg-hist">{hist.length === 0 && <li className="fg-empty">Nothing yet.</li>}{hist.map((h) => <li key={h.id}><a href={h.url} download={h.name}>{h.name}</a><small>{kb(h.size)} · {h.note}</small></li>)}</ul>
          <p className="fg-help">Files are built in your browser and never uploaded. They are lost when you close the tab, so download what you need.</p>
        </section>
      </main>

      <footer className="fg-chat">
        <div className="fg-msgs" aria-live="polite">{msgs.slice(-3).map((m, i) => <p key={i} className={m.who}>{m.text}</p>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }}>
          <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={aiOn ? "Ask Forge: write a 6-slide deck on supply chains, or shorten section 2" : "Ask Forge: make 5 slides from my Marketing notes"} aria-label="Ask Forge" />
          <button className="fg-btn" type="submit" disabled={thinking}>{thinking ? "…" : "Send"}</button>
        </form>
      </footer>
      {busy && <Press label={`.${fm.ext}`} onDone={finished} />}
      {intro && <div className="fg-intro" aria-hidden="true"><div className="fg-i-word">FORGE</div><div className="fg-i-bar" /></div>}
    </div>
  );
}
