import { AIError, type Out, type PCfg, type PId, type Req } from "./types";

const fail = async (r: Response): Promise<never> => {
  let msg = ""; try { const j = await r.json() as { error?: { message?: string } | string; message?: string }; msg = typeof j.error === "string" ? j.error : j.error?.message ?? j.message ?? ""; } catch { /* body not JSON */ }
  const k = r.status === 401 || r.status === 403 ? "auth" : r.status === 429 ? "rate" : r.status >= 500 ? "server" : "bad";
  throw new AIError(k, (msg || `HTTP ${r.status}`).slice(0, 220), r.status);
};
const net = (e: unknown): never => {
  if (e instanceof AIError) throw e;
  if (e instanceof DOMException && e.name === "AbortError") throw new AIError("abort", "Cancelled");
  throw new AIError("network", "Could not reach the provider. It may be offline, blocked by the browser (CORS), or blocked by an extension.");
};

/** Reads a text/event-stream body and calls back with each `data:` payload. */
async function sse(r: Response, onData: (d: string) => void) {
  const rd = r.body?.getReader(); if (!rd) throw new AIError("bad", "The provider sent no stream.");
  const dec = new TextDecoder(); let buf = "";
  for (;;) {
    const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true });
    let i: number; while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i).replace(/\r$/, ""); buf = buf.slice(i + 1); if (line.startsWith("data:")) { const d = line.slice(5).trim(); if (d && d !== "[DONE]") onData(d); } }
  }
}

const GEM = "https://generativelanguage.googleapis.com/v1beta";
async function gemini(c: PCfg, q: Req): Promise<Out> {
  const sys = q.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const body: Record<string, unknown> = {
    contents: q.messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    generationConfig: { temperature: q.temp, maxOutputTokens: q.max, ...(q.json && !q.grounding ? { responseMimeType: "application/json" } : {}) },
  };
  if (sys) body.systemInstruction = { parts: [{ text: sys }] };
  if (q.grounding) body.tools = [{ google_search: {} }];
  const stream = !!q.onToken; const url = `${GEM}/models/${encodeURIComponent(c.model)}:${stream ? "streamGenerateContent?alt=sse" : "generateContent"}`;
  const srcs = new Map<string, string>(); let text = "";
  type Chunk = { candidates?: { content?: { parts?: { text?: string }[] }; groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] } }[]; error?: { message?: string } };
  const eat = (j: Chunk) => { const cand = j.candidates?.[0]; const t = (cand?.content?.parts ?? []).map((p) => p.text ?? "").join(""); if (t) { text += t; q.onToken?.(t); } for (const g of cand?.groundingMetadata?.groundingChunks ?? []) if (g.web?.uri) srcs.set(g.web.uri, g.web.title ?? g.web.uri); };
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": c.key }, body: JSON.stringify(body), signal: q.signal });
    if (!r.ok) await fail(r);
    if (stream) await sse(r, (d) => { try { eat(JSON.parse(d) as Chunk); } catch { /* partial chunk */ } }); else eat(await r.json() as Chunk);
  } catch (e) { net(e); }
  if (!text.trim()) throw new AIError("bad", "The model returned no text (it may have been blocked or the answer was empty).");
  return { text, sources: [...srcs].map(([url, title]) => ({ url, title })) };
}

const BASES: Partial<Record<PId, string>> = { openrouter: "https://openrouter.ai/api/v1", groq: "https://api.groq.com/openai/v1" };
const base = (id: PId, c: PCfg) => (id === "custom" ? c.baseUrl : BASES[id]!).replace(/\/+$/, "");
async function openai(id: PId, c: PCfg, q: Req): Promise<Out> {
  const h: Record<string, string> = { "Content-Type": "application/json" }; if (c.key) h.Authorization = `Bearer ${c.key}`;
  if (id === "openrouter") { h["HTTP-Referer"] = location.origin; h["X-Title"] = "Axiom"; }
  const stream = !!q.onToken; let text = "";
  try {
    const r = await fetch(`${base(id, c)}/chat/completions`, { method: "POST", headers: h, signal: q.signal, body: JSON.stringify({ model: c.model, messages: q.messages, temperature: q.temp, max_tokens: q.max, stream }) });
    if (!r.ok) await fail(r);
    type D = { choices?: { delta?: { content?: string }; message?: { content?: string } }[] };
    if (stream) await sse(r, (d) => { try { const t = (JSON.parse(d) as D).choices?.[0]?.delta?.content ?? ""; if (t) { text += t; q.onToken?.(t); } } catch { /* keep-alive or partial */ } });
    else text = ((await r.json()) as D).choices?.[0]?.message?.content ?? "";
  } catch (e) { net(e); }
  if (!text.trim()) throw new AIError("bad", "The model returned no text.");
  return { text };
}
export const callProvider = (id: PId, c: PCfg, q: Req): Promise<Out> => (id === "gemini" ? gemini(c, q) : openai(id, c, q));

/** Real model lists from each provider, so nothing here is a guess that can go stale. OpenRouter free models are those priced at zero. */
export async function listModels(id: PId, c: PCfg): Promise<{ id: string; free?: boolean }[]> {
  try {
    if (id === "gemini") {
      const r = await fetch(`${GEM}/models?pageSize=200`, { headers: { "x-goog-api-key": c.key } }); if (!r.ok) await fail(r);
      const j = await r.json() as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
      return (j.models ?? []).filter((m) => m.supportedGenerationMethods?.includes("generateContent")).map((m) => ({ id: m.name.replace(/^models\//, "") }));
    }
    const h: Record<string, string> = {}; if (c.key) h.Authorization = `Bearer ${c.key}`;
    const r = await fetch(`${base(id, c)}/models`, { headers: h }); if (!r.ok) await fail(r);
    const j = await r.json() as { data?: { id: string; pricing?: { prompt?: string; completion?: string } }[] };
    return (j.data ?? []).map((m) => ({ id: m.id, free: id === "openrouter" ? Number(m.pricing?.prompt ?? 1) === 0 && Number(m.pricing?.completion ?? 1) === 0 : undefined })).sort((a, b) => Number(!!b.free) - Number(!!a.free) || a.id.localeCompare(b.id));
  } catch (e) { return net(e); }
}
