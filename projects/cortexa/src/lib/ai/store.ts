import { useSyncExternalStore } from "react";
import { PIDS, TASKS, type AIState, type LogEntry, type PCfg, type PId, type Task, type Usage } from "./types";

const KEY = "axiom-ai-v1", KEYS = "axiom-ai-keys";
const blank = (model = "", baseUrl = ""): PCfg => ({ key: "", model, baseUrl, on: true });
const initial = (): AIState => ({
  remember: true,
  providers: { gemini: blank("gemini-2.5-flash"), openrouter: blank(), groq: blank("llama-3.3-70b-versatile"), custom: blank("", "http://localhost:11434/v1") },
  search: { order: ["tavily", "brave", "wikipedia"], tavily: "", brave: "", wikipedia: true },
  routes: { scout: ["gemini", "openrouter", "groq", "custom"], quill: ["groq", "gemini", "openrouter", "custom"], forge: ["gemini", "openrouter", "groq", "custom"], study: ["gemini", "openrouter", "groq", "custom"], kronos: ["groq", "gemini", "openrouter", "custom"] },
  temp: 0.4, maxTokens: 2048, grounding: true, usage: {}, log: [],
});
let data: AIState = initial(); const subs = new Set<() => void>();

function read(): void {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<AIState> | null; if (!raw) return;
    const base = initial();
    data = { ...base, ...raw, providers: { ...base.providers, ...raw.providers }, routes: { ...base.routes, ...raw.routes }, search: { ...base.search, ...raw.search } };
    const keys = { ...(JSON.parse(sessionStorage.getItem(KEYS) ?? "{}") as Record<string, string>) };
    for (const p of PIDS) { const k = (raw.remember === false ? keys[p] : data.providers[p].key) ?? ""; data.providers[p] = { ...data.providers[p], key: k }; }
    if (raw.remember === false) { data.search.tavily = keys.tavily ?? ""; data.search.brave = keys.brave ?? ""; }
  } catch { /* corrupt or blocked storage: start blank */ }
}
read();

let t: number | undefined;
function flush() {
  try {
    const s: AIState = JSON.parse(JSON.stringify(data));
    const keys: Record<string, string> = {};
    if (!s.remember) { for (const p of PIDS) { keys[p] = s.providers[p].key; s.providers[p].key = ""; } keys.tavily = s.search.tavily; keys.brave = s.search.brave; s.search.tavily = ""; s.search.brave = ""; }
    localStorage.setItem(KEY, JSON.stringify(s)); if (s.remember) sessionStorage.removeItem(KEYS); else sessionStorage.setItem(KEYS, JSON.stringify(keys));
  } catch { /* storage blocked */ }
}
const emit = () => { subs.forEach((f) => f()); window.clearTimeout(t); t = window.setTimeout(flush, 250); };
addEventListener("pagehide", flush);

export const getAI = () => data;
export const useAI = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => data);
export function patchAI(p: Partial<AIState> | ((s: AIState) => Partial<AIState>)) { data = { ...data, ...(typeof p === "function" ? p(data) : p) }; emit(); }
export const setProvider = (id: PId, p: Partial<PCfg>) => patchAI((s) => ({ providers: { ...s.providers, [id]: { ...s.providers[id], ...p } } }));
export const setRoute = (task: Task, order: PId[]) => patchAI((s) => ({ routes: { ...s.routes, [task]: order } }));
export function record(task: LogEntry["task"], provider: LogEntry["provider"], model: string, ms: number, ok: boolean, note: string) {
  patchAI((s) => {
    const usage = { ...s.usage }; if (provider !== "none") { const u: Usage = usage[provider] ?? { calls: 0, errors: 0, last: "", ms: 0 }; usage[provider] = { calls: u.calls + 1, errors: u.errors + (ok ? 0 : 1), last: ok ? "ok" : note.slice(0, 120), ms }; }
    return { usage, log: [{ at: new Date().toISOString(), task, provider, model, ms, ok, note: note.slice(0, 160) }, ...s.log].slice(0, 40) };
  });
}
export function forgetKeys() { patchAI((s) => ({ providers: Object.fromEntries(PIDS.map((p) => [p, { ...s.providers[p], key: "" }])) as AIState["providers"], search: { ...s.search, tavily: "", brave: "" } })); try { sessionStorage.removeItem(KEYS); } catch { /* ignore */ } }
export const usable = (id: PId, s: AIState = data) => { const p = s.providers[id]; return p.on && (id === "custom" ? !!p.baseUrl && !!p.model : !!p.key && !!p.model); };
export const aiReady = (task: Task, s: AIState = data) => s.routes[task].some((id) => usable(id, s));
export const anyAI = (s: AIState = data) => TASKS.some((t) => aiReady(t.id, s));
