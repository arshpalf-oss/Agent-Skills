import { useEffect, useState } from "react";
import { PIDS, PNAME, TASKS, forgetKeys, listModels, patchAI, setProvider, setRoute, useAI, usable, type PId, type SId } from "../lib/ai";
import { test } from "../lib/ai";
import "./ai.css";

const LINKS: Record<string, [string, string]> = { gemini: ["Get a key", "https://aistudio.google.com/app/apikey"], openrouter: ["Get a key", "https://openrouter.ai/keys"], groq: ["Get a key", "https://console.groq.com/keys"], tavily: ["Get a key", "https://app.tavily.com"], brave: ["Get a key", "https://api-dashboard.search.brave.com"] };
const SNAME: Record<SId, string> = { tavily: "Tavily", brave: "Brave Search", wikipedia: "Wikipedia (no key)" };

function Provider({ id }: { id: PId }) {
  const s = useAI(); const c = s.providers[id]; const u = s.usage[id];
  const [show, setShow] = useState(false); const [models, setModels] = useState<{ id: string; free?: boolean }[]>([]); const [free, setFree] = useState(id === "openrouter");
  const [st, setSt] = useState(""); const [busy, setBusy] = useState(false);
  const load = async () => { setBusy(true); setSt(""); try { const m = await listModels(id, c); setModels(m); setSt(`${m.length} models loaded`); } catch (e) { setSt((e as Error).message); } setBusy(false); };
  const run = async () => { setBusy(true); setSt("Testing…"); const r = await test(id); setSt(r.ok ? `Working. Replied "${r.text}" in ${r.ms} ms` : `Failed: ${r.text}`); setBusy(false); };
  const list = free ? models.filter((m) => m.free !== false) : models;
  return (
    <section className={`ai-card ${usable(id, s) ? "ready" : ""}`}>
      <header><label><input type="checkbox" checked={c.on} onChange={(e) => setProvider(id, { on: e.target.checked })} /> <b>{PNAME[id]}</b></label><span className="ai-state">{usable(id, s) ? "Ready" : c.on ? "Needs " + (id === "custom" ? "URL and model" : "key and model") : "Off"}</span></header>
      {id === "custom" && <label className="ai-f">Base URL<input value={c.baseUrl} onChange={(e) => setProvider(id, { baseUrl: e.target.value.trim() })} placeholder="http://localhost:11434/v1" spellCheck={false} /></label>}
      <label className="ai-f">API key{id === "custom" ? " (optional)" : ""}<span className="ai-key"><input type={show ? "text" : "password"} value={c.key} onChange={(e) => setProvider(id, { key: e.target.value.trim() })} autoComplete="off" spellCheck={false} placeholder={id === "gemini" ? "AIza…" : id === "groq" ? "gsk_…" : id === "openrouter" ? "sk-or-…" : "optional"} /><button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></span></label>
      <label className="ai-f">Model<input list={`ai-m-${id}`} value={c.model} onChange={(e) => setProvider(id, { model: e.target.value.trim() })} spellCheck={false} placeholder={id === "openrouter" ? "Load models, then pick a free one" : "model id"} /><datalist id={`ai-m-${id}`}>{list.slice(0, 300).map((m) => <option key={m.id} value={m.id}>{m.free ? "free" : ""}</option>)}</datalist></label>
      <div className="ai-row">
        <button onClick={load} disabled={busy || (id !== "custom" && id !== "openrouter" && !c.key)}>Load models</button>
        <button onClick={run} disabled={busy || !usable(id, s)}>Test</button>
        {id === "openrouter" && <label className="ai-chk"><input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} /> Free models only</label>}
        {LINKS[id] && <a href={LINKS[id][1]} target="_blank" rel="noreferrer">{LINKS[id][0]} ↗</a>}
      </div>
      {id === "openrouter" && <p className="ai-sm">Models not marked free can cost money. Pick from the free list unless you mean to pay.</p>}
      {id === "custom" && <p className="ai-sm">Works with any OpenAI-compatible server (Ollama, LM Studio, vLLM). Local servers must allow this page's origin (for Ollama, set OLLAMA_ORIGINS).</p>}
      {st && <p className="ai-st" role="status">{st}</p>}
      {u && <p className="ai-sm">{u.calls} call{u.calls === 1 ? "" : "s"} · {u.errors} failed · last: {u.last}{u.ms ? ` · ${u.ms} ms` : ""}</p>}
    </section>
  );
}

export function AISettings({ onClose }: { onClose: () => void }) {
  const s = useAI();
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  const mv = (t: (typeof TASKS)[number]["id"], i: number, d: -1 | 1) => { const a = [...s.routes[t]], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setRoute(t, a); };
  const so = (id: SId, d: -1 | 1) => { const a = [...s.search.order], i = a.indexOf(id), j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; patchAI({ search: { ...s.search, order: a } }); };
  return (
    <div className="ai-back" role="dialog" aria-modal="true" aria-label="AI channels" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ai-panel">
        <header className="ai-top"><h2>AI channels</h2><button onClick={onClose} aria-label="Close">Close</button></header>
        <p className="ai-warn"><b>Keys stay in this browser.</b> They are stored unencrypted in this browser's storage and sent only to the provider you choose. Anyone who can use this browser profile can read them, so use this on your own device only. Text you send to a model leaves your device, and free tiers may keep or train on it (I cannot confirm each provider's current terms).</p>
        <label className="ai-chk big"><input type="checkbox" checked={s.remember} onChange={(e) => patchAI({ remember: e.target.checked })} /> Remember keys on this device (off = forget when the tab closes)</label>

        <h3>Model providers</h3>
        <div className="ai-grid">{PIDS.map((id) => <Provider key={id} id={id} />)}</div>

        <h3>Web search for Scout</h3>
        <div className="ai-grid">
          <section className="ai-card">
            <p className="ai-sm">Tried in this order; the first one that returns results is used. With none, Scout answers from the model alone and says so.</p>
            {s.search.order.map((id, i) => (
              <div key={id} className="ai-srow">
                <span>{i + 1}. {SNAME[id]}</span>
                {id !== "wikipedia" ? <input type="password" value={s.search[id]} onChange={(e) => patchAI({ search: { ...s.search, [id]: e.target.value.trim() } })} placeholder="API key" autoComplete="off" /> : <label className="ai-chk"><input type="checkbox" checked={s.search.wikipedia} onChange={(e) => patchAI({ search: { ...s.search, wikipedia: e.target.checked } })} /> On</label>}
                <button onClick={() => so(id, -1)} aria-label={`Move ${SNAME[id]} up`}>↑</button><button onClick={() => so(id, 1)} aria-label={`Move ${SNAME[id]} down`}>↓</button>
                {LINKS[id] && <a href={LINKS[id][1]} target="_blank" rel="noreferrer">key ↗</a>}
              </div>
            ))}
            <p className="ai-sm">Tavily and Brave are called straight from the browser. I cannot confirm that either allows that from every origin; if a search is blocked you will see the reason, and a small proxy would be needed. Wikipedia works without a key but only covers encyclopedia topics.</p>
            <label className="ai-chk"><input type="checkbox" checked={s.grounding} onChange={(e) => patchAI({ grounding: e.target.checked })} /> Use Gemini's built-in Google Search when no search provider returns results</label>
          </section>
        </div>

        <h3>Routing</h3>
        <p className="ai-sm">Each tool tries its providers top to bottom and moves on when one fails or is rate limited. With none ready, the tool uses its built-in rules.</p>
        <div className="ai-grid">{TASKS.map((t) => (
          <section className="ai-card" key={t.id}>
            <header><b>{t.name}</b><span className="ai-state">{s.routes[t.id].some((p) => usable(p, s)) ? "AI on" : "Rules only"}</span></header>
            <p className="ai-sm">{t.job}</p>
            {s.routes[t.id].map((p, i) => <div key={p} className="ai-srow"><span className={usable(p, s) ? "ok" : "off"}>{i + 1}. {PNAME[p]}</span><button onClick={() => mv(t.id, i, -1)} aria-label={`Move ${PNAME[p]} up`}>↑</button><button onClick={() => mv(t.id, i, 1)} aria-label={`Move ${PNAME[p]} down`}>↓</button></div>)}
          </section>))}</div>

        <h3>Generation</h3>
        <div className="ai-row"><label className="ai-f grow">Creativity {s.temp.toFixed(1)}<input type="range" min={0} max={1} step={0.1} value={s.temp} onChange={(e) => patchAI({ temp: Number(e.target.value) })} /></label><label className="ai-f grow">Max reply length (tokens)<input type="number" min={256} max={8192} step={256} value={s.maxTokens} onChange={(e) => patchAI({ maxTokens: Math.max(256, Math.min(8192, Number(e.target.value) || 2048)) })} /></label></div>

        <h3>Recent calls</h3>
        <ul className="ai-log">{s.log.length === 0 && <li>No calls yet.</li>}{s.log.slice(0, 10).map((l, i) => <li key={i} className={l.ok ? "" : "bad"}><b>{l.task}</b> {l.provider} {l.model} · {l.ms} ms · {l.ok ? "ok" : l.note}</li>)}</ul>
        <div className="ai-row"><button className="danger" onClick={() => { if (confirm("Remove every saved API key from this browser?")) forgetKeys(); }}>Forget all keys</button><button onClick={() => patchAI({ log: [], usage: {} })}>Clear log</button></div>
      </div>
    </div>
  );
}
