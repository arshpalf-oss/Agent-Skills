import { getAI } from "./store";
import type { SId } from "./types";

export type Hit = { title: string; url: string; snippet: string; via: SId };
export type SearchOut = { hits: Hit[]; via: SId | null; answer?: string; errors: string[] };
const strip = (h: string) => h.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();

async function tavily(q: string, n: number, key: string): Promise<{ hits: Hit[]; answer?: string }> {
  const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify({ query: q, max_results: n, include_answer: true, search_depth: "basic" }) });
  if (!r.ok) throw new Error(`Tavily HTTP ${r.status}`);
  const j = await r.json() as { answer?: string; results?: { title: string; url: string; content: string }[] };
  return { answer: j.answer, hits: (j.results ?? []).map((x) => ({ title: x.title, url: x.url, snippet: x.content.slice(0, 400), via: "tavily" as const })) };
}
async function brave(q: string, n: number, key: string): Promise<{ hits: Hit[] }> {
  const r = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=${n}`, { headers: { Accept: "application/json", "X-Subscription-Token": key } });
  if (!r.ok) throw new Error(`Brave HTTP ${r.status}`);
  const j = await r.json() as { web?: { results?: { title: string; url: string; description?: string }[] } };
  return { hits: (j.web?.results ?? []).map((x) => ({ title: strip(x.title), url: x.url, snippet: strip(x.description ?? ""), via: "brave" as const })) };
}
async function wikipedia(q: string, n: number): Promise<{ hits: Hit[] }> {
  const r = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=${n}&format=json&origin=*`);
  if (!r.ok) throw new Error(`Wikipedia HTTP ${r.status}`);
  const j = await r.json() as { query?: { search?: { title: string; snippet: string; pageid: number }[] } };
  return { hits: (j.query?.search ?? []).map((x) => ({ title: x.title, url: `https://en.wikipedia.org/?curid=${x.pageid}`, snippet: strip(x.snippet), via: "wikipedia" as const })) };
}

/** Tries the configured search channels in order and returns the first that gives results. Any failure is reported, never hidden. */
export async function webSearch(q: string, n = 6): Promise<SearchOut> {
  const s = getAI().search, errors: string[] = [];
  for (const id of s.order) {
    try {
      if (id === "tavily" && s.tavily) { const o = await tavily(q, n, s.tavily); if (o.hits.length) return { ...o, via: id, errors }; errors.push("Tavily: no results"); }
      else if (id === "brave" && s.brave) { const o = await brave(q, n, s.brave); if (o.hits.length) return { ...o, via: id, errors }; errors.push("Brave: no results"); }
      else if (id === "wikipedia" && s.wikipedia) { const o = await wikipedia(q, n); if (o.hits.length) return { ...o, via: id, errors }; errors.push("Wikipedia: no results"); }
    } catch (e) { errors.push(`${id}: ${e instanceof TypeError ? "blocked or offline (the browser may refuse this provider; it may need a proxy)" : (e as Error).message}`); }
  }
  return { hits: [], via: null, errors };
}
export const searchReady = (s = getAI().search) => (s.tavily && s.order.includes("tavily")) || (s.brave && s.order.includes("brave")) || (s.wikipedia && s.order.includes("wikipedia"));
