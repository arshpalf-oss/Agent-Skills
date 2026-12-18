import { callProvider } from "./providers";
import { getAI, record, usable } from "./store";
import { AIError, PNAME, type Msg, type Out, type PId, type Task } from "./types";

export type Answer = Out & { provider: PId; model: string; ms: number; tried: string[] };
const cool = new Map<PId, number>(); // provider -> time it may be used again after a rate limit

export type Ask = { task: Task; system?: string; messages?: Msg[]; user?: string; json?: boolean; signal?: AbortSignal; onToken?: (t: string) => void; grounding?: boolean; maxTokens?: number; temp?: number };

/** Sends the request down the tool's route: first usable provider, then the next one on auth, rate, network or server errors. Throws AIError("none") when nothing is set up so the tool can use its rule-based fallback. */
export async function ask(a: Ask): Promise<Answer> {
  const s = getAI(); const messages: Msg[] = [...(a.system ? [{ role: "system" as const, content: a.system }] : []), ...(a.messages ?? []), ...(a.user ? [{ role: "user" as const, content: a.user }] : [])];
  const chain = s.routes[a.task].filter((id) => usable(id, s)); if (!chain.length) throw new AIError("none", "No AI provider is set up for this tool.");
  const tried: string[] = []; let last: AIError | null = null;
  for (const id of chain) {
    if ((cool.get(id) ?? 0) > Date.now()) { tried.push(`${PNAME[id]}: cooling down after a rate limit`); continue; }
    const c = s.providers[id], t0 = performance.now();
    try {
      const o = await callProvider(id, c, { messages, json: a.json, temp: a.temp ?? s.temp, max: a.maxTokens ?? s.maxTokens, signal: a.signal, onToken: a.onToken, grounding: a.grounding && id === "gemini" && s.grounding });
      const ms = Math.round(performance.now() - t0); record(a.task, id, c.model, ms, true, "ok"); return { ...o, provider: id, model: c.model, ms, tried };
    } catch (e) {
      const err = e instanceof AIError ? e : new AIError("network", String(e)); if (err.kind === "abort") throw err;
      record(a.task, id, c.model, Math.round(performance.now() - t0), false, `${err.kind}: ${err.message}`);
      if (err.kind === "rate") cool.set(id, Date.now() + 60_000);
      tried.push(`${PNAME[id]}: ${err.message}`); last = err; a.onToken && void 0;
    }
  }
  throw new AIError(last?.kind ?? "network", tried.length ? tried.join(" | ") : "All providers are cooling down. Try again in a minute.");
}

/** One-off connection test for the Settings screen. */
export async function test(id: PId) {
  const c = getAI().providers[id], t0 = performance.now();
  try { const o = await callProvider(id, c, { messages: [{ role: "user", content: "Reply with the single word OK." }], temp: 0, max: 16 }); const ms = Math.round(performance.now() - t0); record("test", id, c.model, ms, true, "ok"); return { ok: true as const, ms, text: o.text.trim().slice(0, 40) }; }
  catch (e) { const err = e instanceof AIError ? e : new AIError("network", String(e)); record("test", id, c.model, Math.round(performance.now() - t0), false, `${err.kind}: ${err.message}`); return { ok: false as const, ms: 0, text: err.message, kind: err.kind }; }
}
